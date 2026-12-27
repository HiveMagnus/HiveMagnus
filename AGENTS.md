# Site contributor instructions

This repository is the public website for the Hive:Magnus suite at `hivemagnus.com`: a static
Vite and TypeScript page plus Markdown guides for people and agents. It documents the products;
it does not ship any of them. Each product's own repository is the source of truth.

## Layout

- `index.html`: page shell, head metadata and the Schema.org JSON-LD graph.
- `src/`: the homepage. `content.ts` holds its words (the two deployments, an Ops server and Agent
  servers, with their installers and steps; the fourteen products grouped by the server they run
  on, Hive and HiveXUI on both; the outcomes, the developer pieces and the product screens), `walkthroughs.ts`
  the interactive walkthroughs, `diagram.ts` the architecture figure (an SVG diagram for wide
  screens and a stacked map for narrow ones, from the same labels), `icons.ts` the icons,
  `main.ts` the markup and behavior and `style.css` the styles. `release.ts` reads the reviewed
  suite release and its pins from `virtual:hm-versions`.
- `public/install.sh`: the bootstrap script behind the homepage's one-line install,
  `curl -fsSL https://hivemagnus.com/install.sh | bash`. It only clones a Hive release tag,
  verifies it against the pinned publisher key and starts its `hive.sh`;
  `scripts/install-script.test.mjs` tests it against a local repository of signed synthetic
  releases, with stub `git` and `curl`.
- `data/versions.json`: the one source of version facts, generated from the signed Hive release
  manifests by `scripts/sync-versions.mjs`: every release from 3.0.0 with its pinned versions, digests
  (for Hive 4, from both the Ops and the Agent server manifest, with the server of each component),
  staged Ardent and publication date, the reviewed release (`current`), and hand-written upgrade
  rules and notes.
- `vite.config.mjs`: fills the `{{hm.*}}` version tokens in the Markdown and text docs, generates
  `compatibility.md` and `llms-full.txt`, and adds Git `<lastmod>` dates to the sitemap, in the
  build and in the dev server. The helpers are in `scripts/lib/`.
- `public/`: copied into `dist/`, with tokens filled. Agent docs (`llms.txt`, `index.md`,
  `guides/*.md`), captures, `_headers` (security headers and CSP), `_redirects`, `404.html`,
  `sitemap.xml`, `install.sh`, `.well-known/security.txt` and font licenses.
- `scripts/`: the site, version, link and browser checks, the version sync, unit tests, the
  capture scripts, the Emberfold sample input and the Gitleaks tooling.
- `docs/`: [deployment and rollback](docs/deployment.md), [media provenance](docs/media.md),
  [how to update the guides](docs/agent-guides.md) and `release-records/`, the earlier dated
  release records of each guide (not published).
- `deployment/node-build/`: the Node.js definition Cloudflare Pages builds with.

## Commands

Use Node.js from `.node-version` (24.22.3).

```bash
npm ci
npm test               # unit tests of the build and check helpers
npm run build          # tsc --noEmit, then vite build into dist/
npm run check          # guide index, internal links and anchors, JSON-LD CSP hash, bash -n, generated docs
npm run check:versions # no stale suite version in current-state text; add -- --manifest, -- --latest
npm run check:browser  # scripts/check-browser.js in the pinned Playwright CLI against the preview
npm run check:links    # external links, GitHub links at their refs; set GITHUB_TOKEN
npm run preview        # serve dist/ on http://127.0.0.1:4173/
bash scripts/gitleaks.sh --staged
```

Run `npm test`, `npm run build`, `npm run check` and `npm run check:versions` before every commit.
The `Site` workflow runs them all on every pull request and push to `main` (with the version data
compared to the signed manifest), and daily also fails when Hive has published a release newer
than the reviewed one. For UI
changes, also inspect desktop and mobile captures under the ignored `output/playwright/`
(`npx playwright-cli open http://127.0.0.1:4173/` uses the pinned CLI).
Activate the hooks once per clone with `git config core.hooksPath .githooks` after
`bash scripts/install-gitleaks.sh`; see [CONTRIBUTING](CONTRIBUTING.md). Never use `--no-verify`.

## Stable release policy

This policy applies to Hive products. Cloudflare Pages still deploys site changes from
`main`. Keep private candidates out of public guides, version data and installers.

- Publish at most one stable Hive release per calendar day. Individual products and plugins
  have no daily limit. Release only when needed. Batch ready changes together.
  Use SemVer for fixes, features and breaking changes.
- Prioritize critical security, installation and authentication fixes within the daily limit.
  Keep all required reviews, tests, signatures and publishing approvals.
- Merge documentation and housekeeping to `main` without cutting a release.
- Test exact `main` commits privately without public tags or publication. Never move release tags.

## Content rules

- Public repository: no credentials, personal emails, usernames, home paths, hostnames, real
  IPs, account IDs, private infrastructure or operational state, in files, captures, commit
  messages or PR text. Gitleaks catches secrets only; review the rest yourself. Use
  `example.com` names and documentation address ranges. Product screenshots use synthetic data
  in a released HiveXUI build, never an operational installation (see [media provenance](docs/media.md)).
- Check every command, version, flag and claim against the owning repository at its release
  tag before publishing it, and follow [docs/agent-guides.md](docs/agent-guides.md) when a
  release changes. Do not claim a release or production readiness that the owning repository's
  docs do not.
- HiveXUI is the one browser UI of a Hive installation: show product screens as areas of
  HiveXUI and call it "the UI", never a console. Product APIs stay usable on their own. Magnus 5 uses
  HiveXUI at `/fleet`. Standalone Cindertrace and its lab use HiveXUI in local mode.
  ChatterMost retains its native web client for standalone and desktop use.
- Ardent has its own repository and guide and can be managed by Magnus; it is headless and its
  section shows Magnus mission control. In Hive 4 its profiles run on Agent servers; the Ops
  server refuses them. Emberfold shows a verified CLI excerpt. Lucent and
  Ardent Project Studio have no capture yet: their sections show drawings labelled `DRAWING`
  (Lucent's four modes, Studio's four areas), never a mock-up that could pass for a screen.
  Inference runtimes and model storage stay external to Hive.
- Lucent is an optional Ardent extension, not a component of the Hive manifest, so it has no
  version token. Its claims stay tied to its acceptance ledger at the reviewed tag: say what has
  run live and what has fixture coverage only, and that it starts off.
- `public/install.sh` stays a thin bootstrap: it may ask GitHub's release index for the newest
  published Hive release, clone that release tag (or the one named with `--release X.Y.Z`) from
  `https://github.com/HiveMagnus/Hive.git`, ask before installing git, and start that release's
  `hive.sh`. Before it runs anything from the checkout it must verify it: the publisher key
  whose SHA-256 it pins (or a key reached from it through rotation statements each signed by the
  key they retire) signed the release manifest, and the manifest pins exactly the checkout's
  controller files. It must not install anything else, run as root on its own, take the pinned
  key or the repository from the environment, hard-code a release version, or name any other
  host. Everything it runs from one `main` function called on its last line, so a cut-off
  download runs nothing. When Hive rotates its publisher key, update the pinned fingerprint.
  Test a change in a disposable container, never on an operator host, and keep the homepage's
  "From a clone" command equal to Hive's documented manual install.
- Embermend claims stay tied to its acceptance ledger and compatible signed Hive releases;
  production starts with scoped assessment and disabled mutation policies.

## Gotchas

- Editing the JSON-LD `<script>` in `index.html` changes its CSP hash: update the exact
  SHA-256 in `public/_headers` (`npm run check` prints the expected value). Do not loosen the policy.
- Every Markdown guide must also be listed in `public/llms.txt`, `public/sitemap.xml`, the
  no-JavaScript fallback and the JSON-LD graph in `index.html`; `npm run check` enforces it.
- The page's CSP has `style-src 'self'`: no `style` attributes or `<style>` elements, in the
  HTML or in the SVG diagram. Style by class in `src/style.css`; SVG presentation attributes
  are fine.
- A product added to `projects` in `src/content.ts` must also get a place in a layer, a screen
  in `areas`, a node in both figures of `src/diagram.ts` and an accent in `src/style.css`;
  `npm run check:browser` checks that the page and both figures show every product.
- Write the reviewed release and its pins in docs as tokens, not literals: `{{hm.suite}}`,
  `{{hm.version:COMPONENT}}` and `{{hm.since:COMPONENT}}` (components are the manifest's, plus
  `ardent` and `magnus-agent`). An unknown token fails the build. Literal versions in dated
  records and in sentences about a specific release stay literal.
- `public/404.html` must stay: without it Pages answers unknown paths with `index.html` and 200.
- Keep the build static: no Pages Functions, bindings or analytics.
- Cloudflare Pages deploys `main` automatically; branches get preview deployments. See
  [deployment](docs/deployment.md).
