import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateManifest, validateProjectPaths } from '../scripts/contract.mjs';

const example = JSON.parse(readFileSync(new URL('../examples/diszig.docs.json', import.meta.url), 'utf8'));

test('public opt-in manifest is valid', () => {
  assert.equal(validateManifest(example).path, 'diszig');
});

test('rejects unsupported versions and obsolete provider configuration', () => {
  assert.throws(() => validateManifest({ ...example, schemaVersion: 2 }));
  assert.throws(() => validateManifest({ ...example, origin: 'https://example.com' }));
});

test('rejects reserved, nested, and malformed URL paths', () => {
  for (const path of ['api', '_next', '.well-known', 'assets', 'favicon', 'mintlify-assets', '/diszig', 'a/b', 'UPPER', 'a--b']) {
    assert.throws(() => validateManifest({ ...example, path }), path);
  }
});

test('rejects traversal, absolute paths, URLs and malformed directory paths', () => {
  for (const contentDirectory of ['..', '.', '../docs', 'docs/../private', 'docs/..', '/docs', 'C:/docs', 'https://example.com', 'docs\\pages', 'docs//pages', 'docs/']) {
    assert.throws(() => validateManifest({ ...example, contentDirectory }), contentDirectory);
  }
  for (const contentDirectory of ['docs', 'docs/src/content/docs', '.documentation/content', 'docs-v2/public_assets']) {
    assert.doesNotThrow(() => validateManifest({ ...example, contentDirectory }), contentDirectory);
  }
});

test('assets are optional and their directory is independently validated', () => {
  const withoutAssets = { ...example };
  delete withoutAssets.assetsDirectory;
  assert.doesNotThrow(() => validateManifest(withoutAssets));
  assert.throws(() => validateManifest({ ...example, assetsDirectory: '../private' }));
});

test('duplicate enabled paths fail; disabled manifests do not claim routes', () => {
  assert.throws(() => validateProjectPaths([example, { ...example, name: 'Another project' }]), /Duplicate/);
  assert.doesNotThrow(() => validateProjectPaths([example, { ...example, enabled: false }]));
});
