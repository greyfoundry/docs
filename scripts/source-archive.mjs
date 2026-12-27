import { gunzipSync } from 'node:zlib';
import tar from 'tar-stream';

const fileLimit = 5 * 1024 * 1024;
const archiveLimit = 32 * 1024 * 1024;

export async function readSourceArchive(repository, revision, manifest) {
  if (!/^greyfoundry\/[A-Za-z0-9_.-]+$/.test(repository) || !/^[a-f0-9]{40,64}$/.test(revision)) throw new Error('Invalid source archive identity.');
  const response = await fetch(`https://codeload.github.com/${repository}/tar.gz/${revision}`, { redirect: 'error', signal: AbortSignal.timeout(60_000), cache: 'no-store' });
  if (!response.ok || !response.body) throw new Error(`Source archive request failed: ${repository}`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > archiveLimit) throw new Error(`Source archive exceeds size limit: ${repository}`);
    chunks.push(chunk);
  }
  const bytes = gunzipSync(Buffer.concat(chunks), { maxOutputLength: 200 * 1024 * 1024 });
  const root = `${repository.split('/')[1]}-${revision}/`;
  return extractSourceFiles(bytes, root, manifest);
}

// Inspect archive entries in memory; never execute source scripts or extract
// archive-controlled paths onto the filesystem. Content size remains bounded.
export function extractSourceFiles(bytes, root, manifest) {
  const extract = tar.extract();
  const files = new Map();
  let entries = 0, selectedBytes = 0;
  return new Promise((resolve, reject) => {
    extract.on('entry', (header, stream, next) => {
      if (++entries > 50_000 || !header.name.startsWith(root)) return extract.destroy(new Error('Invalid source archive inventory.'));
      const path = header.name.slice(root.length);
      const selected = path.startsWith(`${manifest.contentDirectory}/`) || (manifest.assetsDirectory && path.startsWith(`${manifest.assetsDirectory}/`));
      if (!selected || header.type === 'directory') { stream.resume(); stream.on('end', next); return; }
      if (header.type !== 'file' || header.size > fileLimit || files.has(path)) return extract.destroy(new Error(`Unsupported source archive entry: ${path}`));
      const chunks = [];
      let size = 0;
      stream.on('data', chunk => {
        size += chunk.length;
        selectedBytes += chunk.length;
        if (size > fileLimit || selectedBytes > 64 * 1024 * 1024) extract.destroy(new Error('Imported source exceeds size limit.'));
        else chunks.push(chunk);
      });
      stream.on('error', reject);
      stream.on('end', () => { files.set(path, Buffer.concat(chunks)); next(); });
    });
    extract.on('error', reject);
    extract.on('finish', () => resolve(files));
    extract.end(bytes);
  });
}
