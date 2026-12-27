import { validateManifest, validateProjectPaths } from './contract.mjs';
import { readSourceArchive } from './source-archive.mjs';

const limit = 5 * 1024 * 1024;
const isSafePath = path => typeof path === 'string' && /^[A-Za-z0-9_./-]+$/.test(path) && !path.split('/').some(part => !part || part === '.' || part === '..');

export async function githubJSON(path) {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Invalid GitHub API path.');
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'greyfoundry-docs' };
  if (process.env.DOCS_GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.DOCS_GITHUB_TOKEN}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(`https://api.github.com${path}`, { headers, redirect: 'error', signal: AbortSignal.timeout(20_000), cache: 'no-store' });
    if (response.status === 404) return null;
    if (response.status >= 500 && attempt < 2) continue;
    if (!response.ok) throw new Error(`GitHub source request failed (HTTP ${response.status}): ${path.split('?')[0]}`);
    return response.json();
  }
}

function decodeFile(value, label) {
  if (!value || value.encoding !== 'base64' || typeof value.content !== 'string' || value.size > limit) {
    throw new Error(`Missing, unsupported, or oversized source file: ${label}`);
  }
  const bytes = Buffer.from(value.content, 'base64');
  if (bytes.length > limit) throw new Error(`Oversized source file: ${label}`);
  return bytes;
}

export async function importProjects({ api = githubJSON, overrides = {}, owner = 'greyfoundry' } = {}) {
  if (owner !== 'greyfoundry') throw new Error('Only public Greyfoundry sources are supported.');
  const repos = [];
  let complete = false;
  for (let page = 1; page <= 100; page++) {
    const result = await api(`/orgs/${owner}/repos?type=public&per_page=100&page=${page}`);
    if (!Array.isArray(result)) throw new Error('Incomplete repository enumeration.');
    repos.push(...result);
    if (result.length < 100) { complete = true; break; }
  }
  if (!complete) throw new Error('Repository pagination limit exceeded.');
  const eligible = repos.filter(repo => !repo.private && !repo.archived && !repo.fork);
  const validOverrides = new Set(eligible.map(repo => repo.full_name));
  for (const [repo, revision] of Object.entries(overrides)) {
    if (!validOverrides.has(repo) || !/^[a-f0-9]{40,64}$/.test(revision)) throw new Error(`Invalid preview source override: ${repo}`);
  }
  const projects = [], manifests = [], pages = new Map(), assets = new Map(), assetRoutes = [];
  for (const repo of eligible) {
    if (typeof repo.name !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(repo.name) || repo.full_name !== `${owner}/${repo.name}`) throw new Error('Unexpected repository identity.');
    const prefix = `/repos/${owner}/${repo.name}`;
    const override = overrides[repo.full_name];
    const found = await api(`${prefix}/contents/.greyfoundry/docs.json${override ? `?ref=${override}` : ''}`);
    if (!found) continue;
    const ref = override ? null : await api(`${prefix}/git/ref/heads/${encodeURIComponent(repo.default_branch)}`);
    const revision = override || ref?.object?.sha;
    if (!revision || !/^[a-f0-9]{40,64}$/.test(revision)) throw new Error(`Cannot pin source revision: ${repo.full_name}`);
    const pinned = override ? found : await api(`${prefix}/contents/.greyfoundry/docs.json?ref=${revision}`);
    const manifest = validateManifest(JSON.parse(decodeFile(pinned, repo.full_name).toString('utf8')), repo.full_name);
    manifests.push(manifest);
    if (!manifest.enabled) continue;
    validateProjectPaths(manifests);
    const tree = await api(`${prefix}/git/trees/${revision}?recursive=1`);
    if (!tree || !Array.isArray(tree.tree) || tree.truncated) throw new Error(`Incomplete source inventory: ${repo.full_name}`);
    // One immutable archive avoids one REST request per page/asset and its
    // unauthenticated API rate limit. Fixture APIs still supply individual blobs.
    const archive = api === githubJSON ? await readSourceArchive(repo.full_name, revision, manifest) : null;
    const docPrefix = `${manifest.contentDirectory}/`;
    const assetPrefix = manifest.assetsDirectory ? `${manifest.assetsDirectory}/` : null;
    let pageCount = 0;
    const routes = new Set();
    const projectAssets = [];
    for (const entry of tree.tree) {
      const isAsset = assetPrefix && entry.path.startsWith(assetPrefix);
      const isDoc = entry.path.startsWith(docPrefix) && !isAsset && (/\.mdx?$/.test(entry.path) || entry.path.endsWith('/meta.json'));
      if (!isDoc && !isAsset) continue;
      if (entry.type === 'tree') continue;
      if (entry.type !== 'blob' || entry.mode === '120000') throw new Error(`Unsupported source link: ${repo.full_name}/${entry.path}`);
      const relative = entry.path.slice((isAsset ? assetPrefix : docPrefix).length);
      if (!isSafePath(relative)) throw new Error(`Unsupported source path: ${repo.full_name}/${entry.path}`);
      if (isAsset && !/\.(?:svg|png|jpe?g|webp|gif|avif|ico|woff2?|ttf|otf|pdf|txt|md)$/i.test(relative) && !/(^|\/)(LICENSE|NOTICE)$/.test(relative)) throw new Error(`Unsupported public asset type: ${relative}`);
      if (entry.size > limit) throw new Error(`Oversized source file: ${entry.path}`);
      const bytes = archive ? archive.get(entry.path) : decodeFile(await api(`${prefix}/git/blobs/${entry.sha}`), entry.path);
      if (!bytes || (archive && bytes.length !== entry.size)) throw new Error(`Incomplete source archive file: ${entry.path}`);
      const output = `${manifest.path}/${relative}`;
      if (isDoc) {
        if (pages.has(output)) throw new Error(`Duplicate source output: ${output}`);
        pages.set(output, bytes);
        if (/\.mdx?$/.test(relative)) {
          const route = `/${manifest.path}/${relative.replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '')}`.replace(/\/$/, '');
          if (routes.has(route)) throw new Error(`Duplicate documentation page: ${route}`);
          routes.add(route);
          pageCount++;
        }
      } else {
        if (assets.has(output)) throw new Error(`Duplicate public asset: ${output}`);
        assets.set(output, bytes);
        projectAssets.push(`/${output}`);
        assetRoutes.push({ source: `/${output}`, destination: `/_projects/${output}` });
      }
    }
    if (!routes.has(`/${manifest.path}`)) throw new Error(`No index page for ${repo.full_name}`);
    if (projectAssets.some(route => routes.has(route))) throw new Error(`A public asset collides with a documentation page: ${repo.full_name}`);
    const metaPath = `${manifest.path}/meta.json`;
    const existingMeta = pages.has(metaPath) ? JSON.parse(pages.get(metaPath).toString('utf8')) : {};
    pages.set(metaPath, Buffer.from(`${JSON.stringify({ ...existingMeta, title: manifest.name, root: true }, null, 2)}\n`));
    projects.push({ name: manifest.name, path: manifest.path, description: manifest.description, repository: `https://github.com/${repo.full_name}`, revision, contentDirectory: manifest.contentDirectory, pageCount });
  }
  projects.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return { catalogue: { schemaVersion: 1, projects, assetRoutes }, pages, assets };
}
