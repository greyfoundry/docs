import test from 'node:test';
import assert from 'node:assert/strict';
import { importProjects } from '../scripts/import-source.mjs';
import { fixtureAPI } from './fixtures/source-api.mjs';

test('an empty discovery produces no advertised project links', async () => {
  const result = await importProjects({ api: fixtureAPI('empty') });
  assert.deepEqual(result.catalogue.projects, []);
  assert.equal(result.pages.size, 0);
});

test('catalogue entries require imported index pages and pin every source file', async () => {
  const calls = [];
  const api = fixtureAPI();
  const result = await importProjects({ api: path => { calls.push(path); return api(path); } });
  assert.deepEqual(result.catalogue.projects.map(project => project.path), ['diszig', 'taviolo']);
  assert.equal(result.catalogue.projects[0].pageCount, 2);
  assert.equal(result.pages.has('diszig/public/mark.svg'), false);
  assert.equal(result.assets.has('diszig/mark.svg'), true);
  assert.deepEqual(result.catalogue.assetRoutes[0], { source: '/diszig/mark.svg', destination: '/_projects/diszig/mark.svg' });
  assert.ok(calls.some(path => path.includes(`?ref=${'a'.repeat(40)}`)));
  assert.ok(calls.some(path => path.includes(`/git/trees/${'a'.repeat(40)}`)));
});

test('disabled manifests have no content, assets, or catalogue entry', async () => {
  const result = await importProjects({ api: fixtureAPI('projects', manifest => ({ ...manifest, enabled: false })) });
  assert.equal(result.catalogue.projects.length, 0);
  assert.equal(result.pages.size, 0);
});

test('duplicate paths stop the complete import', async () => {
  await assert.rejects(importProjects({ api: fixtureAPI('projects', manifest => ({ ...manifest, path: 'same' })) }), /Duplicate project path/);
});

test('missing indexes, partial trees, and source failures cannot yield partial success', async () => {
  for (const failure of ['index', 'tree', 'api']) {
    const api = fixtureAPI();
    await assert.rejects(importProjects({ api: async path => {
      if (failure === 'api' && path.includes('/taviolo/')) throw new Error('source unavailable');
      const result = await api(path);
      if (path.includes('/git/trees/')) {
        if (failure === 'tree') return { ...result, truncated: true };
        if (failure === 'index') return { ...result, tree: result.tree.filter(file => !file.path.endsWith('/index.mdx')) };
      }
      return result;
    } }));
  }
});

test('repository pagination is complete before inspecting manifests', async () => {
  const names = Array.from({ length: 100 }, (_, index) => ({ name: `repo-${index}`, full_name: `greyfoundry/repo-${index}`, default_branch: 'main' }));
  const calls = [];
  const result = await importProjects({ api: async path => {
    calls.push(path);
    const page = new URL(path, 'https://api.github.com').searchParams.get('page');
    if (page === '1') return names;
    if (page === '2') return [];
    return null;
  } });
  assert.ok(calls[1].includes('page=2'));
  assert.deepEqual(result.catalogue.projects, []);
});
