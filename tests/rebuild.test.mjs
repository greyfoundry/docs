import test from 'node:test';
import assert from 'node:assert/strict';
import { requestRebuild } from '../scripts/rebuild.mjs';

const authorized = () => new Request('https://example.test/api/rebuild', { headers: { authorization: 'Bearer local-test-secret' } });
const settings = { secret: 'local-test-secret', hook: 'https://api.vercel.com/v1/integrations/deploy/test-project/test-only-hook', production: true };

test('missing and incorrect credentials never trigger a deployment', async () => {
  const send = () => { throw new Error('Must not be called'); };
  assert.equal((await requestRebuild(new Request('https://example.test'), { ...settings, send })).status, 401);
  assert.equal((await requestRebuild(authorized(), { ...settings, secret: undefined, send })).status, 401);
});

test('preview and unconfigured jobs cannot enqueue production deployments', async () => {
  assert.equal((await requestRebuild(authorized(), { ...settings, production: false })).status, 403);
  assert.equal((await requestRebuild(authorized(), { ...settings, hook: undefined })).status, 503);
});

test('authorized jobs request a fresh build and report acceptance only', async () => {
  let called = false;
  const response = await requestRebuild(authorized(), { ...settings, send: async (url, options) => {
    called = true;
    assert.equal(url.hostname, 'api.vercel.com');
    assert.equal(url.searchParams.get('buildCache'), 'false');
    assert.equal(options.method, 'POST');
    return Response.json({ job: { id: 'test-job' } });
  } });
  assert.ok(called);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { queued: true, jobId: 'test-job' });
});

test('malformed hooks and upstream failures are reported without leaking hook values', async () => {
  for (const hook of ['https://example.test/secret', 'not-a-url', settings.hook]) {
    const response = await requestRebuild(authorized(), { ...settings, hook, send: async () => new Response('', { status: 503 }) });
    assert.equal(response.status, 502);
    assert.equal((await response.text()).includes(hook), false);
  }
});
