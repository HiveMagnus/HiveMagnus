# Public media provenance

All HiveXUI captures show a real, released HiveXUI build with synthetic data. They are illustrative, not evidence of a production fleet, live agent activity, backend authorization or workflow parity.

## HiveXUI captures, 2026-12-12

The thirteen captures in `public/captures/` show HiveXUI 0.24.0, the release Hive 4.0.6 and 4.0.7 pin, in its two Hive 4 editions: the Ops edition on the Ops server and the Agents edition on Agent servers. Each frame on the page names its edition.

| Asset (`public/captures/`) | Edition | HiveXUI screen | Page section |
| --- | --- | --- | --- |
| `hive-overview.webp` | Ops | Hive > Installation (the Ops server overview) | Hive |
| `palette.webp` | Ops | Command palette over the installation overview | HiveXUI |
| `fleet-overview.webp` | Ops | Magnus > Fleet overview | Hero, Magnus |
| `fleet-map.webp` | Ops | Magnus > Fleet map | Magnus |
| `fleet-mission.webp` | Ops | Magnus > Mission Control | Magnus, Ardent |
| `identity.webp` | Ops | Oathweave > Users, scrolled to the directory | Oathweave |
| `embermend-recommendations.webp` | Ops | Embermend > Recommendations | Embermend |
| `cindertrace-overview.webp` | Ops | Cindertrace > Security overview | Cindertrace |
| `cindertrace-case.webp` | Ops | Cindertrace > Cases, one case | Cindertrace |
| `models.webp` | Agents | Emberpath > Traces | Emberpath |
| `memories.webp` | Agents | HiveMem > Memories | HiveMem |
| `skills.webp` | Agents | HiveSkills catalogue | HiveSkills |
| `chat.webp` | Agents | ChatterMost, Town square channel | ChatterMost |

How they were made:

- Each edition was built from HiveXUI tag `v0.24.0` (commit `d17acb4`) with `HIVEXUI_EDITION=ops` or `agents` and served by `vite preview` on loopback, as HiveXUI's own screenshot walkthrough does (`playwright.walkthrough.config.ts`).
- No product backend ran. Every API answer came from the browser: HiveXUI's mocked runtime for its accessibility tests (`e2e/a11y/mock-runtime.ts`, fictional `example.com` people and hosts) plus the answers in `scripts/capture-hivexui-editions.spec.ts` for what that runtime leaves out: Magnus fleet statistics, topology, dependency health and per-node keys, readiness checks, HiveMem browse data, Emberpath traces, the HiveSkills catalogue and the 2026-11-12 Embermend recommendation. The spec checks each of its answers against the schema HiveXUI validates it with.
- The live event stream is a connected stream that sends nothing, served in the page, so the fleet pages show it as live. The browser clock is fixed to 2026-11-12 12:00 UTC and moved forward in 15-second steps on the fleet overview so its CPU and memory trend draws.
- All data is synthetic: hosts `node-01.example.com` to `node-14.example.com`, addresses from `192.0.2.0/24` and `198.51.100.0/24`, `example.com` accounts (alice, bob, carol), the installation `example-lab` with Agent servers `agents-east` and `agents-lab`. Source names such as UniFi DNS label synthetic Cindertrace sources; no such system was connected.
- The recent commands are short ones on purpose: in HiveXUI 0.24.0 a long command overlaps its status badge in the fleet overview's Recent commands panel.
- Headless Chromium at 1440 × 900 CSS pixels with `deviceScaleFactor` 2 and the dark theme. The PNGs are 2880 × 1800, with no crop or edits, encoded to WebP at quality 82 with ImageMagick (`convert -strip -quality 82 -define webp:method=6`). Every image was reviewed at full size for hostnames, addresses, emails, usernames and names before publication.

To reproduce, in a HiveXUI checkout at the pinned tag after `npm ci`:

```bash
mkdir -p e2e/site && cp ../HiveMagnus/scripts/capture-hivexui-editions.spec.ts e2e/site/capture.spec.ts
sed "s#testDir: 'e2e/walkthrough'#testDir: 'e2e/site'#" playwright.walkthrough.config.ts > playwright.site.config.ts
npx playwright test --config playwright.site.config.ts --project ops-dark --project agents-dark
```

The PNGs land in `output/site-captures/`. The legacy URLs `/captures/hive-console.webp` and `/captures/embermend-recommendations.png` redirect (301) to their current captures through `public/_redirects`.

## Social preview

`public/og.svg` names the fourteen projects and shows `captures/fleet-overview.webp`, cropped, in a console-styled frame; the rest is original SVG artwork. `scripts/render-og.mjs` renders it to `public/og.png` at 1200 × 630 in Chromium with the site's own fonts: `node scripts/render-og.mjs --playwright-from ../HiveXUI`.

## Emberfold CLI excerpt

| Asset | Source revision | Capture scenario |
| --- | --- | --- |
| Emberfold CLI excerpt | `@hivemagnus/emberfold-cli@0.9.0` | Selected fields from actual `prepare --dry-run` output for `scripts/samples/emberfold.json`, with values unchanged; no model calls. First captured with `0.1.0`; `0.2.1`, `0.2.2` and `0.9.0` (rechecked 2026-12-12) produce identical output |

Reproduce the Emberfold output from the site checkout:

```bash
npx --package @hivemagnus/emberfold-cli@0.9.0 emberfold prepare --input scripts/samples/emberfold.json --dry-run
```

The system atlas, brand mark, and project icons are original SVG/CSS artwork; the gallery's colors follow HiveXUI's public design tokens. DM Sans, Space Grotesk, and IBM Plex Mono are self-hosted; their licenses ship in `public/licenses/`.

## Drawn figures, 2026-12-01

Two product sections and the architecture have figures that are drawings, not captures. They are HTML and SVG in the page, built from text in `src/content.ts` and `src/diagram.ts`, and contain no screenshot.

| Figure | Where | What it states | Source |
| --- | --- | --- | --- |
| Lucent's four modes | Lucent section, labelled `DRAWING` | `off`, `observe`, `advise`, `automatic-within-policy` and what each may do on an ordinary task | The modes table of Lucent's README at tag `v0.2.2` |
| Studio's four areas | Ardent Project Studio section, labelled `DRAWING` | Team, Room, Agents and the Cognitive Lab | HiveXUI's `docs/STUDIO.md` and changelog at tag `v0.19.0` |
| Architecture diagram | Architecture section | The HTTPS ingress, HiveXUI and Oathweave, the products behind their own APIs, the fleet hosts Magnus manages and external inference | The product guides on this site and Hive's `docs/HIVE_ARCHITECTURE.md` |

Lucent's Cognitive Lab and Studio have no capture yet. When they get one, it follows the rules above: a disposable installation, synthetic data and a review of every image at full size. Until then the drawings keep their `DRAWING` label, so nobody takes them for a product screen.

## Earlier captures

From 2026-11-05 to 2026-12-11 the site showed the single HiveXUI of Hive 3 (revision `565eec4`), captured from a disposable Hive full-profile installation seeded with synthetic data, and an Embermend screen from HiveXUI 0.3.0 with recommendation answers supplied in the browser (2026-11-12). Those images, their scripts and this file's earlier text are in Git history.

