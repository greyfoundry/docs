# Source-agent contract

Copy the matching agent prompt into the existing project agent's conversation:

- [Diszig](diszig.md)
- [Taviolo](taviolo.md)

Both agents work in their own source repositories. The central repository is [greyfoundry/docs](https://github.com/greyfoundry/docs), which owns one shared Next.js/Fumadocs app at `docs.greyfoundry.dev`.

## Shared requirements

1. Read the current [manifest schema](../manifest.schema.json) and [architecture](../planning/fumadocs.md) before changing content.
2. Add `.greyfoundry/docs.json` with the correct project path and actual content/asset directories. Examples are in [examples](../examples).
3. Keep authored content in the project repository. Do not create a separate production Fumadocs app or new central registry entry.
4. Export `.md`, `.mdx`, and Fumadocs `meta.json` navigation. Each content root needs an index page and root navigation metadata. Retain the existing content directory if practical.
5. Prefer plain Markdown. If interactive UI is essential, agree a shared component mapping with the central implementation and use the current Fumadocs APIs. Do not assume Mintlify or Astro components will render unchanged.
6. Public assets come from `assetsDirectory` and mount at `/{path}/`. For example, `docs/public/brand/logo.svg` becomes `/diszig/brand/logo.svg` for Diszig. Prefix project page links and asset URLs correctly. Avoid asset/page path collisions and imports of repository-local TypeScript, Astro, CSS, or React files.
7. Preserve all substantive authored information and stable page paths. Report any compatibility exceptions, generated material, or migration gaps explicitly.
8. Use a dedicated branch, preserve unrelated work, run relevant source checks, and open a draft PR. Do not merge or remove live hosting yet. Content that breaks the old renderer belongs in the draft until the central preview has verified the replacement.
9. Return the draft PR URL, exact commit SHA, manifest, content/assets directories, page inventory, component mapping, redirects needed, validation results, and remaining blockers.

The central build discovers manifests on public repositories' default branches each week or on a manual rebuild. Source draft branches do not go live automatically. The central implementation must support an explicit draft-commit override for integration qualification, restricted to non-production previews.

The published schema and validator cover the manifest contract only. The central app/importer are still pending; do not report renderer, search, or deployed behavior as tested until a real Fumadocs integration has run.
