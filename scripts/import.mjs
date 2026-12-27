import { mkdir, writeFile, rm, lstat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { importProjects } from './import-source.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const overrides = JSON.parse(process.env.DOCS_SOURCE_OVERRIDES || '{}');
if (Object.keys(overrides).length && process.env.VERCEL_ENV === 'production') throw new Error('Draft source overrides are forbidden in production.');
// Fixtures support local browser tests only and can never enter a Vercel deployment.
const fixture = process.env.DOCS_TEST_FIXTURE;
if (fixture && process.env.VERCEL) throw new Error('Test content is forbidden in Vercel deployments.');
const options = fixture ? await import('../tests/fixtures/source-api.mjs').then(({ fixtureAPI }) => ({ api: fixtureAPI(fixture) })) : { overrides };
const result = await importProjects(options);

// Only clear these fixed, repository-owned generated directories, after discovery
// succeeds. Refuse symlinks/junctions so cleanup cannot escape the workspace.
for (const relative of ['.generated', 'public/_projects']) {
  const target = resolve(root, relative);
  if (!target.startsWith(`${resolve(root)}${process.platform === 'win32' ? '\\' : '/'}`)) throw new Error('Invalid generated directory.');
  const info = await lstat(target).catch(error => { if (error.code !== 'ENOENT') throw error; });
  if (info?.isSymbolicLink()) throw new Error('Generated directories cannot be symbolic links.');
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
}
await mkdir(join(root, '.generated/content'), { recursive: true });
for (const [path, bytes] of result.pages) {
  const target = join(root, '.generated/content', path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);
}
for (const [path, bytes] of result.assets) {
  const target = join(root, 'public/_projects', path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);
}
await writeFile(join(root, '.generated/catalogue.json'), `${JSON.stringify(result.catalogue, null, 2)}\n`);
console.log(`Imported ${result.catalogue.projects.length} published project(s) at pinned source revisions.`);
