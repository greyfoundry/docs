# Greyfoundry Docs

The shared documentation home for Greyfoundry, intended for **https://docs.greyfoundry.dev**.

One Next.js/Fumadocs app renders documentation from participating public Greyfoundry repositories. Each project opts in with `.greyfoundry/docs.json`; its content stays in its own repository and appears at `/{path}`. The root page is a searchable project directory.

## Current status

The application is deployed at [docs.greyfoundry.dev](https://docs.greyfoundry.dev) from the `docs` project in the GreyFoundry Vercel team. It includes the root homepage, responsive project directory, Fumadocs sections, shared search, source importer, manifest validation, and authenticated rebuild handler. The homepage links only to projects with an imported index page; before projects opt in it displays an empty state.

During migration, existing `/diszig` URLs continue to use the verified Mintlify origin while the homepage stays on Fumadocs. This compatibility route and its provider asset routes are automatically omitted as soon as Diszig appears in the imported catalogue. It does not create a homepage listing or replace the manifest-based publication flow.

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

The importer copies Markdown/MDX and Fumadocs `meta.json` navigation under the project's path, and public assets under the same prefix. For example, `docs/public/logo.svg` becomes `/diszig/logo.svg`. A source `index.mdx` becomes `/diszig`. The source repository and revision are inferred by discovery, not claimed by the manifest.

Only public Greyfoundry repositories participate initially. No central list of projects needs manual updates. Source-repository review controls publication: a valid enabled manifest merged to the default branch is included on the next successful rebuild.

## Rebuild behavior

- **Weekly:** the native Vercel schedule in `vercel.json` calls this project's private Deploy Hook every Monday at 03:17 UTC, subject to platform scheduling jitter. The job needs the Production secrets below before it can successfully request a deployment.
- **Manual:** run **Rebuild documentation** in this repository's Actions tab, selecting `main`.
- **Central app changes:** normal Vercel Git integration builds changes to this repository.

The weekly job targets `/api/rebuild`, which rejects requests without a matching `Authorization: Bearer <CRON_SECRET>` header. Set `CRON_SECRET` and `VERCEL_DEPLOY_HOOK` in Vercel's Production environment. Previews cannot enqueue production rebuilds. The handler reports a queued deployment, not completed publication.

Every build discovers the current source manifests and pins each source to one commit before importing files. Content and assets are read from one bounded public source archive per project, avoiding a separate REST request for every page. A failed or incomplete discovery/build must leave the last successful deployment serving traffic. Discovery runs on every build even when the central commit did not change.

The Deploy Hook URL belongs in the GitHub Actions secret `VERCEL_DEPLOY_HOOK` and the Vercel job's server environment. Never put it in a manifest, public page, or `NEXT_PUBLIC_*` variable. The hook targets this repository's `main` branch. A successful hook request means deployment was requested, not that deployment succeeded.

## Documentation

- [Refined architecture and implementation steps](planning/fumadocs.md)
- [Project onboarding and source-content contract](CONTRIBUTING.md)
- [Manifest JSON Schema](manifest.schema.json)

Project maintainers own their content and manifests. The central implementation owns the app, importer, homepage, search, Vercel job/hook, and domain. Projects share one production documentation application.

The portal self-hosts the Manrope typeface, copyright 2018 The Manrope Project Authors, under the SIL Open Font License 1.1. Its unchanged copyright and license notice ships at [`/assets/licenses/manrope.txt`](public/assets/licenses/manrope.txt).

## Develop and validate

Requires Node.js 24 and npm:

```sh
npm ci
npm run check
npm run build
npm run typecheck
npm run dev
npm run validate -- --manifest /absolute/path/to/project/.greyfoundry/docs.json
```

`npm run dev` and `npm run build` discover current public sources before compiling. An optional `DOCS_GITHUB_TOKEN` can increase the GitHub API rate limit; no source-access token is required for public repositories. Store it as a Vercel sensitive variable, with read-only repository contents and metadata permissions; never use a `NEXT_PUBLIC_*` variable. Source archives are public and receive no credential. Discovery failures stop the build. Generated content, public asset copies and source provenance live in `.generated/` and `public/_projects/` and are not committed.

`npm run test:browser` runs desktop and mobile tests against local test sources. Set `DOCS_TEST_FIXTURE=empty` to check the no-projects state. Test sources are forbidden in Vercel deployments. `DOCS_SOURCE_OVERRIDES` accepts a JSON object mapping a public repository's full name to an immutable commit for local/preview qualification; overrides are forbidden in production.

The files in `examples/` illustrate the manifest contract; a valid example alone does not publish a project. Actual source directories, compilation and rendered pages must pass integration checks.
