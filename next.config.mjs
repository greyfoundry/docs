import { createMDX } from 'fumadocs-mdx/next';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrationRoutes } from './scripts/migration-routes.mjs';

const withMDX = createMDX();

const catalogue = JSON.parse(readFileSync(new URL('./.generated/catalogue.json', import.meta.url), 'utf8'));

export default withMDX({
  reactStrictMode: true,
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)),
  async rewrites() {
    const compatibility = process.env.DOCS_TEST_FIXTURE ? [] : migrationRoutes(catalogue.projects);
    return { beforeFiles: [...catalogue.assetRoutes, ...compatibility], afterFiles: [], fallback: [] };
  },
});
