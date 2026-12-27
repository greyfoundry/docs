# Prompt for the Diszig agent

Prepare `greyfoundry/diszig` for the shared Greyfoundry Fumadocs site.

The user chose one public central repository, `https://github.com/greyfoundry/docs`, hosting `https://docs.greyfoundry.dev`. Diszig documentation will render directly at `/diszig` in that single Next.js/Fumadocs app. Public source repositories opt in with `.greyfoundry/docs.json`; the central app discovers and imports them on weekly/manual rebuilds. We are replacing the earlier Mintlify reverse-proxy approach.

Your task is the source content, navigation, assets and manifest in **Diszig's repository**. The central agent owns the actual shared application, homepage, importer, search, Vercel setup and DNS. Do not create another production docs app, configure Mintlify subpath routing, or change the central repository.

Start by reading the repository's `AGENTS.md`, current git status, and current docs. The last read found the default branch `master`, Mintlify navigation in `docs/docs.json`, and MDX pages under `docs/`; recheck current state rather than overwriting work. Read these central contracts:

- https://github.com/greyfoundry/docs/blob/main/planning/fumadocs.md
- https://github.com/greyfoundry/docs/blob/main/manifest.schema.json
- https://github.com/greyfoundry/docs/blob/main/handoffs/README.md

Do the following on a dedicated branch:

1. Inventory every authored page and its existing path. Preserve content, code samples, links, brand assets and any explicit redirects. Do not replace substantive docs with generated summaries.
2. Port Mintlify-specific navigation from `docs/docs.json` to Fumadocs `meta.json` files. Preserve group order and page coverage. Make the project root an independent Fumadocs navigation root, titled Diszig, with a working index page.
3. Audit every Mintlify-specific MDX component and directive. Convert simple components to portable Markdown. For necessary interactive components, propose an explicit Fumadocs mapping and coordinate any required shared component registration with the central agent. Read current Fumadocs documentation; do not assume identical component APIs.
4. Prefer retaining `docs/` as the content directory. If isolation of the portable bundle requires another directory, use it consistently, explain the reason, and update the manifest. Avoid multiple long-term copies of the authored documentation.
5. Put the assets intended for central publication in `docs/public/`, preserving image quality, licensing, alt text and light/dark logo variants. A file at `docs/public/brand/logo.svg` will be served at `/diszig/brand/logo.svg`. Rewrite asset references accordingly. No repository-local application component imports may remain in the portable content.
6. Make internal public page links work under `/diszig`, including nested REST pages, anchors and direct deep links. Preserve existing page paths wherever practical. Keep external links external.
7. Add `.greyfoundry/docs.json` using the central version 1 schema. Set `name` to `Diszig`, `path` to `diszig`, `contentDirectory` to the actual page directory, `assetsDirectory` to the actual public asset directory, and `enabled` to `true`. Provide an accurate short public description. No `origin`, provider, deployment token or central registry entry is needed.
8. Validate the manifest with the central validator, check frontmatter/navigation/page coverage/links/assets, and run relevant existing checks. Qualify the exact content in a central Fumadocs preview when the central app is available. If it is not yet available, explicitly mark rendering/search checks as pending and still complete the source work and draft PR.
9. Open a draft PR. Keep the existing live Mintlify setup intact until the shared `/diszig` section passes integration checks and cutover is coordinated. Do not merge or retire hosting as part of this handoff.

Return the PR URL and exact commit SHA, final manifest, page inventory, component conversion mapping, assets layout, redirect needs, checks run/results and integration blockers. The central agent needs that SHA for a preview import before the default-branch weekly discovery can pick it up.
