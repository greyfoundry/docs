# Greyfoundry Docs

The shared documentation home for Greyfoundry, intended for **https://docs.greyfoundry.dev**.

One Next.js/Fumadocs app will render documentation from participating public Greyfoundry repositories. Each project opts in with `.greyfoundry/docs.json`; its content stays in its own repository and appears at `/{path}`. The root page is a searchable project directory.

## Current status

This repository currently contains the refined architecture, version 1 manifest contract, validation, and ready-to-copy agent handoffs. The Fumadocs app, content importer, Vercel deployment, weekly job, and domain connection are **not implemented or configured yet**. The manual rebuild workflow is included but needs a real Vercel Deploy Hook secret before it can run successfully.

## Project manifest

Place this file at `.greyfoundry/docs.json` on the source repository's default branch:

```json
{
  "$schema": "https://raw.githubusercontent.com/greyfoundry/docs/main/manifest.schema.json",
  "schemaVersion": 1,
  "name": "Diszig",
  "path": "diszig",
  "description": "Documentation for Diszig.",
  "contentDirectory": "docs",
  "assetsDirectory": "docs/public",
  "enabled": true
}
```

The directories must exist in that repository. `assetsDirectory` is optional. Paths are relative to the repository root. `path` is one lowercase, kebab-case URL segment without a leading slash. Disabled manifests do not publish content.

The importer will copy Markdown/MDX and Fumadocs `meta.json` navigation under the project's path, and public assets under the same prefix. For example, `docs/public/logo.svg` becomes `/diszig/logo.svg`. A source `index.mdx` becomes `/diszig`. The source repository and revision are inferred by discovery, not claimed by the manifest.

Only public Greyfoundry repositories participate initially. No central list of projects needs manual updates. Source-repository review controls publication: a valid enabled manifest merged to the default branch is included on the next successful rebuild.

## Rebuild behavior

- **Weekly:** a native Vercel scheduled job calls this project's private Deploy Hook; the proposed schedule is Monday at 03:17 UTC, subject to platform scheduling jitter.
- **Manual:** run **Rebuild documentation** in this repository's Actions tab, selecting `main`.
- **Central app changes:** normal Vercel Git integration builds changes to this repository.

Every build discovers the current source manifests and pins each source to one commit before importing files. A failed or incomplete discovery/build must leave the last successful deployment serving traffic. Discovery runs on every build even when the central commit did not change.

The Deploy Hook URL belongs in the GitHub Actions secret `VERCEL_DEPLOY_HOOK` and the Vercel job's server environment. Never put it in a manifest, public page, or `NEXT_PUBLIC_*` variable. The hook targets this repository's `main` branch. A successful hook request means deployment was requested, not that deployment succeeded.

## Coordination

- [Refined architecture and implementation steps](planning/fumadocs.md)
- [Shared source-content contract](handoffs/README.md)
- [Prompt for the Diszig agent](handoffs/diszig.md)
- [Prompt for the Taviolo agent](handoffs/taviolo.md)
- [Manifest JSON Schema](manifest.schema.json)

The source agents prepare content and manifests. The central implementation owns the app, importer, homepage, search, Vercel job/hook, and domain. Avoid creating a separate production docs app for each project.

## Validate the contract

Requires Node.js 24 and npm:

```sh
npm ci
npm run check
npm run validate -- --manifest /absolute/path/to/project/.greyfoundry/docs.json
```

These commands validate manifests and contract rules; they are not a Fumadocs build or deployment check. The files in `examples/` illustrate the handoff contract; their source directories have not been imported or qualified here.
