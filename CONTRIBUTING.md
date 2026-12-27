# Project onboarding

Greyfoundry documentation lives in its project repositories and is rendered by the shared application in [greyfoundry/docs](https://github.com/greyfoundry/docs) at `docs.greyfoundry.dev`.

The [manifest schema](manifest.schema.json) defines publication metadata. The [architecture](planning/fumadocs.md) describes discovery, imports, rendering and deployment. Examples are in [examples/](examples/).

## Source-content contract

Participating public repositories contain `.greyfoundry/docs.json` with a unique project path and actual content and optional asset directories. Authored content stays in the source repository; a separate production Fumadocs app or central registry entry is not required.

The content directory contains Markdown/MDX pages and Fumadocs `meta.json` navigation. Each project has an index page and root navigation metadata. Existing content directories can remain in use.

Portable content uses plain Markdown or components supported by the shared application. Mintlify and Astro components may need conversion. Shared component mappings belong in the central implementation; repository-local TypeScript, Astro, CSS and React imports cannot be assumed to exist in the central renderer.

The shared MDX map includes native Fumadocs `Cards`/`Card`, `Callout`, `Tabs`/`Tab`, and `Steps`/`Step`. Tabs use an `items` array of labels with matching `Tab` children. These components need no imports in source pages. Native HTML, including `picture`/`source`/`img`, is supported.

Public assets come from `assetsDirectory` and mount at `/{path}/`. For example, `docs/public/brand/logo.svg` becomes `/diszig/brand/logo.svg` for Diszig. Page and asset URLs use the project prefix and must not collide.

Migrations preserve substantive authored information and stable page paths. Compatibility exceptions, generated material, migration gaps and redirect needs should be documented in the technical review.

## Review and qualification

Source changes use a dedicated branch and draft PR, with relevant source checks. Existing live hosting remains in place until the central preview verifies the replacement. Changes that break the old renderer remain unmerged until cutover is coordinated.

An integration review needs the exact source commit SHA, manifest, content and asset directories, page inventory, component mappings, redirects and validation results. These are technical review artifacts, not AI task prompts. Raw AI prompts and agent handoffs stay in private chat rather than tracked files, public documentation or PR descriptions.

The central build discovers manifests on public repositories' default branches each week or on a manual rebuild. Draft branches do not publish automatically. Integration qualification requires an explicit draft-commit override restricted to non-production previews, as described in the implementation plan.

## Validation status

The schema and validator cover the manifest contract. The shared application and importer provide the rendering and integration checks. `npm run check` validates the contract and import/rebuild behavior, `npm run build` compiles current sources, and `npm run test:browser` checks desktop/mobile navigation and search with local test sources. New source content still requires qualification in a real Fumadocs preview before publication.
