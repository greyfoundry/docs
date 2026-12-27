# Shared Fumadocs portal

**Status:** central application, domain, weekly schedule and manual rebuild deployed and verified; source-content cutover remains separate.
**Updated:** 2026-12-27.

This design supersedes the mixed Mintlify/GitHub Pages reverse proxy and central-registry discovery PR design. The central repository is public. Private repositories are out of scope for now.

## Ownership and public URLs

| Component | Owner | Public URL |
| --- | --- | --- |
| Shared Fumadocs application, discovery, builds | `greyfoundry/docs` | `https://docs.greyfoundry.dev` |
| Root project directory | Central app | `/` |
| Diszig source content and navigation | `greyfoundry/diszig` | `/diszig` and descendants |
| Taviolo source content and navigation | `greyfoundry/taviolo` | `/taviolo` and descendants |
| Additional opted-in public repositories | Each source repo | `/{path}` and descendants |

One app serves all projects directly. Source repositories do not need a separately deployed Fumadocs app. Fumadocs layout tabs/root folders provide the project switcher and isolate each sidebar. The central app owns global chrome, accessible navigation, search, metadata, and shared component versions.

For the initial DNS cutover only, preserve the existing live `/diszig` Mintlify URLs through the verified `greyfoundry.mintlify.site` origin. The compatibility routes disappear automatically when Diszig's imported Fumadocs index is available. The homepage continues to list imported projects only. No additional provider sites are onboarded through this bridge.

## Build flow

```text
Weekly Vercel job OR manual action OR central Git change
    -> Vercel Deploy Hook / normal Git deployment
    -> enumerate public Greyfoundry repositories, with pagination
    -> resolve each eligible default branch to a commit
    -> read .greyfoundry/docs.json at that commit
    -> validate enabled manifests and unique paths
    -> import content/assets at the same pinned commits
    -> generate project catalogue, navigation and search data
    -> build and validate the Fumadocs application
    -> publish the complete deployment
```

There is no separately edited `projects.json` source of truth. Build output can contain a generated catalogue/provenance file; it is a deployment artifact, not another maintained registry. New valid manifests are picked up automatically; no central onboarding PR is required.

## Manifest contract

The authoritative contract is [manifest.schema.json](../manifest.schema.json). Keep it small:

- `schemaVersion`: `1`.
- `name`, `description`: public homepage/search metadata.
- `path`: one lowercase kebab-case URL segment, such as `diszig`.
- `contentDirectory`: repository-relative Markdown/MDX source directory.
- `assetsDirectory`: optional repository-relative public asset directory.
- `enabled`: explicit publication control.

The source repository and commit come from the GitHub API. The manifest cannot select arbitrary repositories, external origins, scripts, dependency installation, or build commands. Skip forks and archived repositories initially. A missing manifest opts out; an invalid existing manifest fails the build instead of silently omitting the project. `enabled: false` opts out on the next successful rebuild.

An enabled manifest must reference a directory containing an index page and valid content/navigation. Validate all participating paths together. Reserve `api`, `assets`, `_next`, `_vercel`, `.well-known`, and central metadata endpoints; check project asset/page collisions too. Use an explicit future redirect decision for published path renames.

## Import and rendering rules

Keep authored content in its project repository. Create a clean generated content tree at build time. For a manifest with path `diszig`:

- Import `.md`, `.mdx`, and `meta.json` from its content directory into the central project's Diszig section.
- Ignore host configuration files, lockfiles, executable source files, and caches.
- Exclude the declared asset directory from page discovery when it is nested inside the content directory, so asset licenses/readmes do not become documentation pages.
- Copy the declared public assets to the `/diszig/` asset namespace, preserving relative paths.
- Prefix internal page links with `/diszig` and asset links with `/diszig/`. Source repositories provide normalized links; the importer must validate them, rather than perform blind string replacements.
- Keep stable page paths and all substantive authored content during migration.
- Use plain Markdown or approved central Fumadocs components. Register shared components centrally; do not import repository-local code that will not exist in the central app.
- Record source commit IDs in deployment provenance and use them for stable source/edit links.

The importer must use complete API pagination, bounded requests/retries, fresh source lookups, and immutable commit references. Reject path traversal, symlinks escaping the bundle, duplicate output paths, and incomplete/truncated source inventories. Treat imported MDX as trusted reviewed organisation content; do not run source repository scripts or install source repository dependencies.

Ensure dynamic discovery works with the selected Fumadocs version: use a single statically located generated content collection, or generate literal collection declarations before compilation. Do not assume collection directory strings can come from arbitrary runtime fetches.

Content discovery must run every time the build command runs, before MDX compilation and search indexing. Vercel/dependency caches must not substitute a previous generated content tree. For initial hook qualification, bypass the build cache and prove a source-only change appears while the central commit stays unchanged.

## Homepage

`https://docs.greyfoundry.dev/` is an actual landing page, separate from any project's index page:

- Greyfoundry identity and a short explanation of the docs collection.
- Automatically generated project cards with name, description, documentation link, and public source repository link.
- A quick project filter and access to full-text docs search.
- Stable alphabetical ordering, keyboard navigation, mobile layout, and light/dark themes.
- A deliberate empty state before projects opt in; no links to missing sections.

Each project section has its own sidebar and table of contents, plus a project switcher and a link back to the docs home. Generate canonical URLs and sitemap entries under the central hostname; unknown project/page paths return real 404s.

## Weekly and manual rebuilds

Use a native **Vercel scheduled job** targeting the authenticated `/api/rebuild` handler. The handler's only job is to POST to the project's secret Deploy Hook; discovery and compilation run in the resulting build, not inside the scheduled handler. Requests need the `CRON_SECRET` bearer token and are rejected outside Production.

Proposed expression: `17 3 * * 1`, timezone UTC. Keep the schedule name stable, enable it only for production, and verify it against the actual build output/function identifier. Current Vercel documentation calls the native mechanism Schedules; legacy Cron Jobs are also documented. Use the current supported mechanism when implementing, rather than copying an unverified legacy config.

Manual rebuilds use the included `workflow_dispatch` workflow to POST to the same hook. It is restricted to `main` and needs the Actions secret `VERCEL_DEPLOY_HOOK`. This manual workflow is not the weekly scheduler. Also retain normal Vercel Git integration for central app changes.

Log job/deployment identifiers and failures without logging the hook URL. Triggering the hook must not trigger another hook from the build itself. A hook acceptance response is not proof that the deployment became live. Scheduled timing can have platform jitter; exact-to-the-minute execution is not required.

## Failure and removal behavior

API/rate-limit errors, partial inventories, malformed manifests, path collisions, bad content, and failed builds stop publication. Visitors continue to see the last successful deployment. Do not publish a partially built catalogue with a successful status.

Because current manifests are the source of truth, deleting a manifest or disabling it removes that project's section on the next successful complete build. Repository deletion, transfer, archiving, or changing visibility also affects eligibility. There is no promise to retain removed content automatically. Review path/eligibility changes in the source repository, and preserve explicit redirects when retiring known public URLs.

Rollback means restoring the exact previously built Vercel deployment. Rebuilding an old central commit alone can fetch newer source content, so it is not a reproducible rollback. Keep source commit provenance with the deployment.

## Implementation order and acceptance

1. [x] Create public `greyfoundry/docs` and publish the shared contract and project onboarding documentation.
2. [x] Scaffold one Next.js/Fumadocs app, root homepage, project switcher and project routes; pin compatible versions.
3. [x] Implement the public-repository importer and schema/path/content validation. Test pagination, commit pinning, no-manifest repositories, disabled manifests, collisions and incomplete scans.
4. [ ] Prepare Diszig/Taviolo content through draft PRs in their source repositories. Qualify the exact draft commits in a central preview before merging source changes that would break existing hosting.
5. [ ] Test homepage, both project sections, assets, deep-link reloads, search, canonical metadata, mobile/keyboard behavior and 404s.
6. [ ] Connect the central Vercel project; create a main-branch Deploy Hook; configure the manual trigger and native weekly job.
7. [ ] Attach `docs.greyfoundry.dev`, apply the required DNS record, and verify the production deployment.
8. [ ] Make a harmless source-only documentation change, trigger a manual rebuild without a central commit, and verify that the published page and provenance changed. Confirm the weekly job is enabled and observed.
9. [ ] Retire old provider workflows/domains only after the central sections work and redirects/rollback are decided.

## References

- [Fumadocs Next.js setup and multi-docs](https://www.fumadocs.dev/docs/next)
- [Fumadocs layout tabs](https://www.fumadocs.dev/docs/ui/layouts/docs#layout-tabs-dropdown)
- [Fumadocs page/navigation conventions](https://www.fumadocs.dev/docs/next/page-conventions)
- [Vercel Deploy Hooks](https://vercel.com/docs/deploy-hooks)
- [Vercel Schedules configuration](https://vercel.com/docs/schedules/configuration)
