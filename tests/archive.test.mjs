import test from 'node:test';
import assert from 'node:assert/strict';
import tar from 'tar-stream';
import { extractSourceFiles } from '../scripts/source-archive.mjs';

async function archive(entries) {
  const pack = tar.pack();
  const chunks = [];
  const completion = new Promise((resolve, reject) => { pack.on('data', chunk => chunks.push(chunk)); pack.on('end', () => resolve(Buffer.concat(chunks))); pack.on('error', reject); });
  for (const entry of entries) pack.entry({ name: entry.name, type: entry.type || 'file' }, entry.content || '');
  pack.finalize();
  return completion;
}

test('archive imports only declared content and assets', async () => {
  const files = await extractSourceFiles(await archive([
    { name: 'source/docs/index.mdx', content: '# Documentation' },
    { name: 'source/docs/public/NOTICE', content: 'Source notice' },
    { name: 'source/src/unrelated.js', content: 'not imported' },
  ]), 'source/', { contentDirectory: 'docs', assetsDirectory: 'docs/public' });
  assert.equal(files.size, 2);
  assert.equal(files.get('docs/public/NOTICE').toString(), 'Source notice');
});

test('archives reject unexpected roots and selected symbolic links', async () => {
  await assert.rejects(extractSourceFiles(await archive([{ name: 'other/docs/index.mdx' }]), 'source/', { contentDirectory: 'docs' }), /Invalid source archive/);
  await assert.rejects(extractSourceFiles(await archive([{ name: 'source/docs/link', type: 'symlink' }]), 'source/', { contentDirectory: 'docs' }), /Unsupported source archive/);
});
