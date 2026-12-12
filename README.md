# Hive:Magnus site

Public home for the Hive:Magnus ecosystem at [hivemagnus.com](https://hivemagnus.com).

## Develop

Use Node.js 24.22.3 and exactly TypeScript 6.0.3 with strict typing, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, then run `npm ci` and `npm run dev`. `npm run build` typechecks and emits static files in `dist/`.

The interactive walkthroughs (`src/walkthroughs.ts`) are browser-only explanations. Commands are sourced from the linked repository installation guides and must be rechecked when releases change. UI captures use synthetic data on a disposable installation; never publish a live operator screen, credential, or private endpoint.

The homepage is written for developers deciding whether to adopt the stack. It leads with the one-line install, `curl -fsSL https://hivemagnus.com/install.sh | bash`, then tells the story in order: why the stack exists (eight outcomes, each linking the products it uses), what the install does and what follows it, an architecture diagram, the fourteen products in four layers (the foundation, what an agent needs, the agents, running it safely), the pieces a developer can use without the suite, and the walkthroughs. A closing section repeats the command.

[`public/install.sh`](public/install.sh) is the bootstrap behind that line. It clones the newest published Hive release tag (or the one named with `--release X.Y.Z`) from GitHub into `~/.local/share/hive/releases/X.Y.Z` (or under `HIVE_LAUNCHER_DIR`), verifies it against the Hive publisher key whose fingerprint it pins (the manifest signature, then the controller digest the manifest pins) before running anything from it, and starts that release's `hive.sh --release latest` with the terminal; arguments replace `--release latest`. It asks before installing git and installs nothing else: Hive's guided setup does the rest, with consent. The install section also offers the script to read first and the manual `git clone ... && ./hive.sh --release latest`. The script resolves the release when run, so the site needs no version bump; users can substitute an exact version. When Hive rotates its publisher key, update the pinned fingerprint in the script (`openssl pkey -pubin -in trust/publisher.pub -outform DER | sha256sum` in the Hive repository at the release tag): until then the script follows the signed rotation statements in the release, and refuses a release whose key they do not reach. Linux is available (macOS and Windows are coming). Inference runtimes and model storage stay external.

Tailscale is the recommended optional path to private access to HiveXUI and a certificate. The recommendation links to Tailscale, and its setup modal covers installation and sign-in, MagicDNS and HTTPS Certificates, Hive's explicit certificate helper, and separately scheduled renewal. Hive never installs Tailscale. When Tailscale is already signed in with HTTPS Certificates enabled, guided setup can request this host's certificate; otherwise setup asks for existing certificate files. Bring-your-own certificates remain supported.

The architecture is drawn twice from the same labels in `src/diagram.ts`: an SVG diagram from 960px wide, showing the one HTTPS ingress, HiveXUI and Oathweave behind it, the products with their own APIs, the fleet hosts Magnus manages and external inference; and a stacked map of buttons below that width. Either selects a product for the detail panel.

After `npm run build`, `npm run check:browser` serves the build with the Vite preview and runs `scripts/check-browser.js` in the Playwright CLI pinned in `package.json` (it uses Google Chrome). It checks the section order and navigation, that the install command is visible without scrolling and that `/install.sh` is served whole, the three ways to start the install, all fourteen architecture selections by pointer and keyboard, every product section, capture switching and image loading, walkthroughs, clipboard, modal focus and dismissal, deep links, agent docs, accessibility, text size, diagram text staying inside its boxes, and overflow at desktop, tablet and phone widths. Save review screenshots under the ignored `output/playwright/` directory.

Ten product sections show areas of HiveXUI, the single browser UI. Magnus and Cindertrace have switchable captures. Ardent is headless and is illustrated by a clearly labeled Magnus mission-control capture; Emberfold shows its verified CLI excerpt. Lucent and Ardent Project Studio have no capture yet and show labelled drawings of Lucent's four modes and Studio's four areas. Every section says how to use the product without the rest of the suite, or how it joins an installation. All products remain visible while scrolling, and `#interface-PROJECT`, `#interfaces`, `#uses`, `#paths` and legacy `#security` links remain supported. The footer links the GitHub account and npm publisher profile.

Regenerate captures with `scripts/capture-hivexui-editions.spec.ts` in a HiveXUI checkout at the pinned tag, and the social preview with `scripts/render-og.mjs`. See [media provenance](docs/media.md) for screenshot sources, the drawn figures and the verified CLI example. Font licenses are included in `public/licenses/`.

## Agent documentation

The public agent index is [`public/llms.txt`](public/llms.txt). The Markdown site overview is [`public/index.md`](public/index.md); project guides live in [`public/guides/`](public/guides/). These are static files copied unchanged into the build. The site links them through the For agents section, a no-JavaScript fallback, and discovery links in the HTML head.

Each guide records the public source revision and review date. Before changing commands, fetch the current public repository docs and compare prerequisites, arguments, release versions, and expected results. Review existing website walkthroughs for consistency. Do not test installation examples against an existing operator environment. [Updating the guides](docs/agent-guides.md) lists the files to change for a new suite or product release and keeps the dated review history.

Project metadata is a static Schema.org `SoftwareSourceCode` JSON-LD graph in `index.html`, including Ardent and Lucent, which have their own repositories. If editing that script, update its exact SHA-256 hash in `public/_headers` to preserve the content security policy.

## Deploy

Cloudflare Pages builds the public GitHub repository's `main` branch with `npm run build` and publishes `dist/`. The production domain is `hivemagnus.com`.

See the [deployment and rollback guide](docs/deployment.md), which also covers the Node.js version Pages builds with.

## License

Apache-2.0. Product names and screenshots belong to their respective open source projects.
