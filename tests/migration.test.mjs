import test from 'node:test';
import assert from 'node:assert/strict';
import { migrationRoutes } from '../scripts/migration-routes.mjs';

test('the bridge preserves only known Diszig and provider routes', () => {
  const routes = migrationRoutes([]);
  assert.ok(routes.some(route => route.source === '/diszig'));
  assert.ok(routes.some(route => route.source === '/_mintlify/:path*'));
  assert.ok(routes.every(route => route.destination.startsWith('https://greyfoundry.mintlify.site/')));
  assert.ok(routes.every(route => !['/', '/:path*', '/api/search', '/api/rebuild'].includes(route.source)));
});

test('imported Diszig content automatically retires the compatibility routes', () => {
  assert.deepEqual(migrationRoutes([{ path: 'diszig' }]), []);
  assert.ok(migrationRoutes([{ path: 'taviolo' }]).length > 0);
});
