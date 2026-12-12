import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-600.css";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import {
  afterInstall, areas, coming3x, deployments, developerPieces, isProjectId, layers, lucentModes,
  projectOrder, projects, proofPoints, sharedLayer, studioAreas, useCases, type Capture, type Deployment, type Layer, type ProjectId,
} from "./content";
import { architecture } from "./diagram";
import { icon } from "./icons";
import { HIVE_RELEASE_URL, HIVE_SUITE_RELEASE_URL, HIVE_SUITE_VERSION } from "./release";
import { demoOrder, demos, isDemoId, type DemoId } from "./walkthroughs";

// Page markup and behavior. The words are in content.ts and walkthroughs.ts, the architecture
// figure in diagram.ts.

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const captureSrc = (capture: Capture) => `/captures/${capture.file.endsWith(".png") ? capture.file : capture.file + ".webp"}`;
function requiredElement<T extends Element>(selector: string, constructor: new () => T, root: ParentNode = document): T {
  const element = root.querySelector(selector);
  if (!(element instanceof constructor)) throw new Error(`Missing or invalid element: ${selector}`);
  return element;
}
let activeProject: ProjectId = "hive";
let activeDemo: DemoId = "hive";
let activeStep = 0;
const activeWay: Record<Deployment["id"], number> = { ops: 0, agents: 0 };

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("Missing app root");

const brand = `<span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span><span></span></span><span>Hive<span class="brand-colon">:</span>Magnus</span>`;
const commandBox = (d: Deployment, label: string, modifier = "") =>
  `<div class="command${modifier}"><span class="command-prompt" aria-hidden="true">$</span><pre tabindex="0" aria-label="${label}"><code>${escapeHtml(d.command)}</code></pre><button type="button" data-copy-text="${escapeHtml(d.command)}" aria-label="Copy the ${d.name} install command">${icon("copy")}<span>Copy</span></button></div>`;
const [opsDeployment, agentsDeployment] = deployments;

// The two deployments at a glance, under the hero title.
const deploymentCard = (d: Deployment, i: number) => `<article class="deploy-card deploy-${d.id}" aria-labelledby="deploy-title-${d.id}">
  <div class="deploy-top"><span class="deploy-step" aria-hidden="true">${i + 1}</span><span class="deploy-count">${d.count.toUpperCase()}</span><span class="deploy-ui">${d.ui}</span></div>
  <h2 id="deploy-title-${d.id}">${d.name}</h2><p class="deploy-summary">${d.summary}</p>
  ${commandBox(d, `${d.name} install command`)}
  <ul class="deploy-runs">${d.runs.map(item => `<li>${icon("check")}${item}</li>`).join("")}</ul>
  <p class="deploy-never">${d.never}</p>
  <a class="text-link" href="#install-${d.id}">What the ${d.name} installer does ${icon("arrow")}</a>
</article>`;

// One installer: three ways to start it, and what it does.
const installBlock = (d: Deployment, i: number) => `<div class="install-kind install-${d.id}" id="install-${d.id}">
  <div class="install-kind-head"><span class="deploy-step" aria-hidden="true">${i + 1}</span><h3>${i === 0 ? "Install the Ops server" : "Join an Agent server"}</h3><p>${d.count} · ${d.ui}</p></div>
  <div class="install-grid">
    <div class="install-card">
      <div class="way-tabs" role="tablist" aria-label="Ways to start the ${d.name} install">${d.ways.map((item, j) => `<button type="button" role="tab" id="way-${item.id}" aria-controls="way-panel-${d.id}" aria-selected="${j === 0}" tabindex="${j === 0 ? 0 : -1}" data-kind="${d.id}" data-way="${j}">${item.label}</button>`).join("")}</div>
      <div class="way-panel" id="way-panel-${d.id}" role="tabpanel" aria-labelledby="way-${d.ways[0].id}">
        <div class="command command-block"><pre tabindex="0" aria-label="${d.name} install commands"><code class="way-code"></code></pre><button type="button" class="way-copy" data-kind="${d.id}" aria-label="Copy these ${d.name} install commands">${icon("copy")}<span>Copy</span></button></div>
        <p class="way-note"></p>
      </div>
      <p class="install-meta"><a href="${d.scriptUrl.replace("https://hivemagnus.com", "")}">Read ${d.scriptUrl.split("/").pop()}</a> · <a href="${HIVE_RELEASE_URL}" target="_blank" rel="noopener noreferrer">Latest Hive release</a> · Guides reviewed for <a href="${HIVE_SUITE_RELEASE_URL}" target="_blank" rel="noopener noreferrer">${HIVE_SUITE_VERSION}</a></p>
    </div>
    <ol class="install-steps" aria-label="What the ${d.name} installer does">${d.steps.map(step => `<li><h4>${step.title}</h4><p>${step.text}</p></li>`).join("")}</ol>
  </div>
</div>`;

const layerBlock = (layer: Layer, number: string) => `<div class="layer-head layer-${layer.id}" id="layer-${layer.id}"><span class="layer-number" aria-hidden="true">${number}</span><div><h3>${layer.title}</h3><p>${layer.lede}</p></div></div>${layer.products.map(productSection).join("")}`;
const jumpGroup = (layer: Layer, number: string) => `<div><a class="jump-layer" href="#layer-${layer.id}">${number} ${layer.title}</a>${layer.products.map(id => `<a href="#interface-${id}">${projects[id].name}</a>`).join("")}</div>`;
const starterRevision = "a8767c6d5a5ec0dd5bdd6e34921059039452159c";
const starterPath = "client/examples/upgrade-brief";
const starterCommand = [
  "git clone https://github.com/HiveMagnus/Ardent.git",
  "cd Ardent",
  `git checkout --detach ${starterRevision}`,
  "npm ci && npm run build && npm run client:build",
  'export ARDENT_LLAMA_BASE_URL=http://127.0.0.1:8080',
  'export ARDENT_LLAMA_MODEL=your-loaded-model',
  `run=$(node ${starterPath}/local.mjs demo)`,
  'cat "$run/brief.json"',
  `node ${starterPath}/grading/score.mjs "$run"`,
].join("\n");

const windowBar = (title: string) => `<div class="window-bar"><span class="window-dots" aria-hidden="true">● ● ●</span><span>${title}</span>${icon("hivexui")}</div>`;

const emberfoldTerminal = `<div class="screen-terminal"><div class="terminal-top"><span>EMBERFOLD / CLI</span><span>SYNTHETIC INPUT</span></div><p><span>$</span> emberfold prepare --input emberfold.json --dry-run</p><pre tabindex="0" aria-label="Excerpt from actual Emberfold dry run output">{
  "tokens": {
    "input_tokens": 100,
    "max_input_tokens": 12000,
    "output_reserve_tokens": 4000,
    "method": "estimate"
  },
  "protected_spans_verified": 0,
  "compacted": false,
  "fits": true
}</pre><div class="terminal-foot">ACTUAL OUTPUT EXCERPT · NO MODEL CALLS</div></div>`;
const lucentFigure = `<figure class="figure-card"><div class="figure-top"><span>LUCENT / MODES</span><span>DRAWING</span></div><ol class="mode-ladder">${lucentModes.map((mode, i) => `<li class="mode-step mode-${i}"><span class="mode-index" aria-hidden="true">${i}</span><div><code>${mode.name}</code><p>${mode.text}</p></div></li>`).join("")}</ol><figcaption>A new agent starts at <code>off</code>. You raise the mode; Lucent never raises it for itself.</figcaption></figure>`;
const studioFigure = `<figure class="figure-card"><div class="figure-top"><span>HIVEXUI / STUDIO</span><span>DRAWING</span></div><ul class="studio-areas">${studioAreas.map(area => `<li><strong>${area.name}</strong><p>${area.text}</p></li>`).join("")}</ul><figcaption>A project's four areas. Everything an agent does still goes through Magnus.</figcaption></figure>`;

function productVisual(id: ProjectId) {
  if (id === "emberfold") return emberfoldTerminal;
  if (id === "lucent") return lucentFigure;
  if (id === "ardentstudio") return studioFigure;
  const p = projects[id];
  const captures = areas[id].captures;
  const first = captures[0];
  if (!first) return "";
  const shown = id === "ardent" ? "Magnus mission control" : p.name;
  return `<div class="capture-window">${windowBar(`HiveXUI ${first.edition ?? "Ops"} / ${shown}`)}<a class="capture-link" href="${captureSrc(first)}" target="_blank" rel="noopener noreferrer" aria-label="Open full ${p.name} capture"><img src="${captureSrc(first)}" alt="${first.alt}" loading="lazy" decoding="async" width="2880" height="1800" /></a></div><div class="capture-footer"><p class="capture-caption">${id === "ardent" ? "Managed through Magnus" : "HiveXUI"} · <span class="capture-name">${first.label}</span> · synthetic data</p>${captures.length > 1 ? `<div class="capture-switch" role="group" aria-label="${p.name} capture">${captures.map((capture, i) => `<button type="button" data-capture="${i}" aria-pressed="${i === 0}">${capture.label}</button>`).join("")}</div>` : ""}<a class="capture-full-link" href="${captureSrc(first)}" target="_blank" rel="noopener noreferrer" aria-label="Open full ${p.name} image">Full image ${icon("external")}</a></div>`;
}

function productSection(id: ProjectId) {
  const p = projects[id];
  const area = areas[id];
  return `<article class="product-section project-${id}" id="interface-${id}" tabindex="-1" aria-labelledby="product-title-${id}">
    <div class="product-copy"><div class="product-label">${icon(id)}<span>${p.role}</span></div><h4 id="product-title-${id}">${p.name}</h4><p class="product-tagline">${area.title}</p><p>${area.copy}</p><ul class="product-points">${area.points.map(point => `<li>${icon("check")}${point}</li>`).join("")}</ul>
      <div class="product-alone"><span class="mini-label">${p.alone.label.toUpperCase()}</span>${p.alone.code ? `<pre tabindex="0" aria-label="${p.name}: ${p.alone.label.toLowerCase()}"><code>${escapeHtml(p.alone.code)}</code></pre>` : ""}<p>${p.alone.text}</p></div>
      <div class="product-links"><a class="text-link" href="${p.guide}">Read the guide ${icon("arrow")}</a><a class="text-link source-link" href="${p.href}" target="_blank" rel="noopener noreferrer" aria-label="${p.name} GitHub repository">Source ${icon("external")}</a></div>${area.extra ? `<details class="product-notes"><summary>More about ${p.name}</summary>${area.extra}</details>` : ""}</div>
    <div class="product-visual">${productVisual(id)}</div>
  </article>`;
}

app.innerHTML = `
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header"><div class="shell header-inner">
    <a class="brand" href="#top" aria-label="Hive:Magnus home">${brand}</a>
    <nav class="main-nav" aria-label="Main navigation"><a href="#deployments">Deployments</a><a href="#install">Install</a><a href="#atlas">Architecture</a><a href="#projects">Products</a><a href="#paths">Build</a><a href="#walkthroughs">Guides</a></nav>
    <a class="header-github" href="https://github.com/HiveMagnus" target="_blank" rel="noopener noreferrer">GitHub ${icon("external")}</a>
  </div></header>
  <main id="main">
    <section class="hero" id="top" aria-labelledby="hero-title"><div class="shell hero-inner">
      <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>OPEN SOURCE · APACHE-2.0 · SELF-HOSTED</p>
      <h1 id="hero-title">The open source stack for agents <em>you run yourself.</em></h1>
      <p class="hero-lede">Build an agent on your own model, inspect the work it did, and run your agents on servers kept apart from the identity and fleet control that govern them.</p>
      <nav class="hero-intents" aria-label="Choose how to start">
        <a href="#build-agent">Build your first agent ${icon("arrow")}</a><a href="#install">Install the suite</a>
      </nav>
      <div class="deployments" id="deployments" role="group" aria-labelledby="deployments-title">
        <p class="deployments-title" id="deployments-title"><strong>Two kinds of server.</strong> Install one Ops server for your team, then join as many Agent servers to it as you need.</p>
        <div class="deploy-cards">${deployments.map(deploymentCard).join("")}</div>
        <p class="hero-install-note">Ubuntu or Debian on amd64 or arm64, or 64-bit Raspberry Pi OS on compatible boards. Each installer asks before it installs anything. Both kinds can share one machine, but only separate machines isolate them.<span class="hero-install-links"><a href="#atlas">How the two connect</a> · <a href="#install-3x">Already running Hive 3</a> · <a href="#paths">Use one piece instead</a></span></p>
      </div>
      <figure class="hero-shot"><div class="capture-window">${windowBar("HiveXUI Ops / Magnus")}<img src="/captures/fleet-overview.webp" alt="HiveXUI Ops fleet overview with fourteen synthetic hosts, health gauges and recent commands" width="2880" height="1800" fetchpriority="high" /></div><figcaption>The browser UI of every server: fleet, identity and security on the Ops server; models, memory, skills and chat on Agent servers. <span>Real HiveXUI capture · synthetic data</span></figcaption></figure>
    </div></section>
    <div class="shell proof-strip" role="group" aria-label="What sets it apart">${proofPoints.map(point => `<div>${icon(point.icon)}<span><strong>${point.title}</strong><small>${point.text}</small></span></div>`).join("")}</div>

    <section class="uses-section shell" id="uses" aria-labelledby="uses-title">
      <div class="section-head"><div><span class="section-kicker">WHY IT EXISTS</span><h2 id="uses-title">What an agent needs<br/><span>once you depend on it.</span></h2></div><p>Somewhere to run, a model that stays reachable, memory, tools it can trust and people it answers to. Each of those is a product here, and each has one job.</p></div>
      <ul class="use-cases">${useCases.map(u => `<li class="use-case"><span class="use-case-icon">${icon(u.icon)}</span><h3>${u.title}</h3><p>${u.story}</p><div class="use-case-uses"><span>USES</span>${u.uses.map(id => `<a href="#interface-${id}">${projects[id].name}</a>`).join("")}</div></li>`).join("")}</ul>
    </section>

    <section class="install-section" id="install" aria-labelledby="install-title"><div class="shell">
      <div class="section-head"><div><span class="section-kicker">INSTALL</span><h2 id="install-title">Two installers.<br/><span>The Ops server first, then each Agent server.</span></h2></div><div class="platforms" role="group" aria-label="Installer platforms"><span class="platform-current">Linux</span><span>macOS <small>coming</small></span><span>Windows <small>coming</small></span></div></div>
      ${deployments.map(installBlock).join("")}
      <ul class="install-needs" aria-label="What each server needs"><li>Ubuntu 22.04 or 24.04, or Debian 12 or 13, on amd64 or arm64. This includes 64-bit Raspberry Pi OS based on Bookworm or Trixie.</li><li>sudo on each server, and a DNS name with a TLS certificate for each server's own HTTPS address</li><li>For an Agent server: the tenant, the Ops address and public CA, and a join token from the Ops operator</li><li>Your own model endpoint. Inference stays external.</li></ul>
      <div class="tailscale-recommendation"><span class="recommendation-icon">${icon("signed")}</span><p><strong>Set up <a href="https://tailscale.com/download" target="_blank" rel="noopener noreferrer">Tailscale</a> first.</strong> Our recommended path to private access and an HTTPS certificate. Enable MagicDNS and HTTPS Certificates; guided setup can then request the certificate for you. <a href="/guides/hive.md#prerequisites">All prerequisites</a> · <a href="/guides/hive.md#install">Use your own certificate</a></p><button class="text-link" type="button" data-open-tailscale>Setup guide ${icon("arrow")}</button></div>
      <div class="after-install"><h3>After both are running</h3><ol>${afterInstall.map(step => `<li><h4>${step.title}</h4><p>${step.text}</p>${step.code ? `<code class="path-code">${step.code}</code>` : ""}</li>`).join("")}</ol><p class="after-links"><a class="text-link" href="https://github.com/HiveMagnus/Hive/blob/v${HIVE_SUITE_VERSION}/deployment/OPS.md" target="_blank" rel="noopener noreferrer">Ops guide ${icon("external")}</a><a class="text-link" href="https://github.com/HiveMagnus/Hive/blob/v${HIVE_SUITE_VERSION}/deployment/AGENT_SERVERS.md" target="_blank" rel="noopener noreferrer">Agent server guide ${icon("external")}</a><a class="text-link" href="/guides/hive.md">Hive guide ${icon("arrow")}</a></p></div>
      <div class="response-note install-3x" id="install-3x"><h4>${coming3x.title}</h4><p>${coming3x.text}</p><a href="${coming3x.href}" target="_blank" rel="noopener noreferrer">Split migration guide ${icon("external")}</a></div>
    </div></section>

    <section class="atlas-section" id="atlas" aria-labelledby="atlas-title"><div class="shell">
      <div class="section-head"><div><span class="section-kicker">HOW IT FITS TOGETHER</span><h2 id="atlas-title">The Ops server runs the fleet.<br/><span>Agent servers run the agents.</span></h2></div><p>The Ops server holds identity and fleet control, and calls into each Agent server. An Agent server calls back for three things only: sign-in, its own Registry record and its host agent's Magnus link. A break-in there cannot mint identity or command another server.</p></div>
      <div class="atlas-layout">${architecture()}<div class="atlas-detail" id="atlas-detail" aria-live="polite" aria-atomic="true"></div></div>
    </div></section>

    <section class="products-section shell" id="projects" aria-labelledby="projects-title"><span id="interfaces" class="anchor-alias" aria-hidden="true"></span>
      <div class="section-head"><div><span class="section-kicker">THE STACK, PIECE BY PIECE</span><h2 id="projects-title">Fourteen products,<br/><span>by the server they run on.</span></h2></div><p>The installer and the UI run on both kinds of server; every other product belongs to one of them. Screens are areas of HiveXUI captured with synthetic data. Each product says how to use it without the rest.</p></div>
      <nav class="product-jump-links" aria-label="Explore products">${jumpGroup(sharedLayer, "00")}${layers.map((layer, i) => jumpGroup(layer, `0${i + 1}`)).join("")}</nav>
      ${layerBlock(sharedLayer, "00")}${layers.map((layer, i) => layerBlock(layer, `0${i + 1}`)).join("")}
    </section>

    <section class="build-section" id="paths" aria-labelledby="paths-title"><div class="shell">
      <div class="section-head"><div><span class="section-kicker">FOR DEVELOPERS</span><h2 id="paths-title">Take one piece.<br/><span>Leave the rest.</span></h2></div><p>You do not need the suite to use its parts. These install from npm or run as one container, each from its own repository and release.</p></div>
      <article class="starter" id="build-agent" aria-labelledby="starter-title">
        <div><h3 id="starter-title">Build your first agent</h3>
        <p>Give Ardent two release notes and an amendment. It writes a cited upgrade brief. An independent grader checks the order, the prerequisite, the retired command, and their sources.</p>
        <p>Use Node.js from Ardent’s checkout and a running, tool-capable OpenAI-compatible model. Substitute your endpoint and its loaded model name below.</p>
        <details><summary>Model connection troubleshooting</summary><p>Check that the server lists your model at <code>/v1/models</code>. Copy the exact ID, supply the endpoint key if required, and enable tool calls so the agent can write the brief. A failed grade and a failed model request have separate entries in the run directory.</p></details>
        <a class="text-link" href="https://github.com/HiveMagnus/Ardent/tree/${starterRevision}/${starterPath}">Open the starter source ${icon("external")}</a></div>
        <div class="starter-code"><div class="starter-toolbar"><span>Local terminal</span><button type="button" data-copy-text="${escapeHtml(starterCommand)}" aria-label="Copy the agent quickstart">Copy commands</button></div>
        <pre tabindex="0" aria-label="Agent quickstart commands"><code>${escapeHtml(starterCommand)}</code></pre></div>
        <div class="starter-next" id="improve-agent"><h3>Improve an agent</h3><p>Edit <code>${starterPath}/rule.txt</code> and ask for two-space indentation with the same six fields. Repeat the final three commands and compare the two briefs and their rubric results. The run directory also holds the task ID, artifact digest, and model attempts.</p>
        <p>The reviewer caught a seeded prerequisite error. Across two runs on the same held-out cases, the reviewer introduced formatting defects in one run and corrected them in the other. <a href="/workflow-study.md">Read the cases, timing and token results</a>.</p>
        <a class="text-link" href="/guides/ardent-studio.md">Review work in Studio ${icon("arrow")}</a></div>
      </article>
      <ul class="dev-pieces">${developerPieces.map(piece => `<li><h3>${piece.title}</h3><code>${escapeHtml(piece.code)}</code><p>${piece.text}</p><a href="${piece.href}">${piece.label} ${icon("arrow")}</a></li>`).join("")}</ul>
      <div class="open-source">
        <div><h3>Open, all the way down</h3><p>Every repository is Apache-2.0, with its own changelog and releases. Each carries a CONTRIBUTING.md and an AGENTS.md for coding agents.</p><a class="text-link" href="https://github.com/HiveMagnus" target="_blank" rel="noopener noreferrer">Source on GitHub ${icon("external")}</a></div>
        <div><h3>Docs your agent can read</h3><p>Every guide is plain Markdown with prerequisites, commands and the source revision it was checked against, indexed by an llms.txt.</p><a class="text-link" href="#agents">Agent-ready docs ${icon("arrow")}</a></div>
        <div><h3>Part of the suite, your way</h3><p>Hive's <code>custom</code> profile installs only the products you select, and a reviewed installation file runs <code>plan</code> and <code>install</code> unattended.</p><a class="text-link" href="/guides/hive.md">Hive guide ${icon("arrow")}</a></div>
      </div>
    </div></section>

    <section class="walkthrough-section" id="walkthroughs" aria-labelledby="walkthroughs-title"><div class="shell"><div class="section-head"><div><span class="section-kicker">WALKTHROUGHS</span><h2 id="walkthroughs-title">See each step<br/><span>before you run it.</span></h2></div><p>Start with Hive for the whole stack, or follow one product. These explain the commands without running them.</p></div>
      <div class="install-layout"><div class="demo-sidebar"><div class="demo-tabs" role="tablist" aria-orientation="vertical" aria-label="Choose an installation walkthrough">${demoOrder.map((id, i) => `<button type="button" role="tab" id="tab-${id}" aria-controls="demo-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-demo="${id}"><span>${demos[id].label}</span>${icon("chevron")}</button>`).join("")}</div><p class="demo-disclaimer">Use a fresh host. For an existing installation, follow its upgrade guide.</p><button class="text-link" type="button" data-open-tailscale>Tailscale setup guide ${icon("arrow")}</button></div><div class="demo-panel" id="demo-panel" role="tabpanel" aria-labelledby="tab-hive" tabindex="0"></div></div>
    </div></section>

    <section class="agents-section shell" id="agents" aria-labelledby="agents-title"><div class="section-head"><div><span class="section-kicker">FOR PEOPLE &amp; AGENTS</span><h2 id="agents-title">Docs you can work with.</h2></div><p>Plain Markdown guides with prerequisites, commands and reviewed source revisions.</p></div><div class="agent-index-links"><a class="text-link" href="/llms.txt">Read llms.txt ${icon("arrow")}</a><a class="text-link" href="/index.md">Site overview in Markdown ${icon("arrow")}</a><a class="text-link" href="/compatibility.md">Compatibility matrix ${icon("arrow")}</a><a class="text-link" href="/llms-full.txt">All guides in one file ${icon("arrow")}</a></div><ul class="agent-guides">${projectOrder.map(id => `<li><a href="${projects[id].guide}"><span class="agent-guide-title">${projects[id].name} ${icon("arrow")}</span><span>${projects[id].role}</span></a></li>`).join("")}</ul></section>

    <section class="start-section" id="start" aria-labelledby="start-title"><div class="shell start-inner">
      <h2 id="start-title">Start with the Ops server.</h2>
      <p>A fresh Ubuntu or Debian host, a few questions, and a plan to confirm. Then join an Agent server with the token it gives you.</p>
      <div class="start-commands"><p class="mini-label">1 · OPS SERVER</p>${commandBox(opsDeployment, "Ops server install command, again", " command-dark")}<p class="mini-label">2 · EACH AGENT SERVER</p>${commandBox(agentsDeployment, "Agent server install command, again", " command-dark")}</div>
      <p class="start-links"><a class="text-link" href="https://github.com/HiveMagnus" target="_blank" rel="noopener noreferrer">Browse the source ${icon("external")}</a><a class="text-link" href="/guides/hive.md">Read the Hive guide ${icon("arrow")}</a></p>
    </div></section>
  </main>
  <footer class="site-footer" id="links"><div class="shell"><div class="footer-top"><div><a class="brand" href="#top"><span>Hive<span class="brand-colon">:</span>Magnus</span></a><p>The open source stack for agents you run yourself.<br/>Apache-2.0. On your infrastructure.</p></div><div class="ecosystem-links"><a href="https://github.com/HiveMagnus" target="_blank" rel="noopener noreferrer"><small>EXPLORE THE SOURCE</small><strong>GitHub / HiveMagnus ${icon("external")}</strong></a><a href="https://www.npmjs.com/~hivemagnus" target="_blank" rel="noopener noreferrer"><small>PACKAGES &amp; SDKS</small><strong>npm / hivemagnus ${icon("external")}</strong></a></div></div><div class="footer-projects">${projectOrder.map(id => `<a href="${projects[id].href}">${projects[id].name}</a>`).join("")}<a href="https://github.com/HiveMagnus/HiveMagnus">Site source</a><a href="/install-ops.sh">install-ops.sh</a><a href="/install-agents.sh">install-agents.sh</a><a href="/.well-known/security.txt">Security</a></div><p class="footer-legal">Apache-2.0. Product capabilities and release status are documented in each repository. ChatterMost is independently developed and Mattermost-compatible; Mattermost, Inc. does not affiliate with, endorse, or sponsor it.</p></div></footer>
  <dialog id="tailscale-dialog" aria-labelledby="tailscale-title" aria-describedby="tailscale-intro"><div class="modal-heading"><span class="section-kicker">BEFORE YOU INSTALL</span><button class="modal-close" type="button" aria-label="Close Tailscale setup guide" data-close-tailscale>×</button></div><h2 id="tailscale-title">Get your host ready<br/>with Tailscale.</h2><p id="tailscale-intro">A recommended, optional way to reach HiveXUI privately and get its HTTPS certificate. Hive does not install or sign you into Tailscale.</p><ol class="tailscale-steps"><li><h3>Install and sign in</h3><p>Install Tailscale on your Linux host and the computer you’ll use to open HiveXUI. Sign both into the same tailnet.</p><a class="text-link" href="https://tailscale.com/download" target="_blank" rel="noopener noreferrer">Download Tailscale ${icon("external")}</a></li><li><h3>Enable MagicDNS and HTTPS</h3><p>In your Tailscale admin console’s DNS settings, turn on MagicDNS and HTTPS Certificates.</p><a class="text-link" href="https://tailscale.com/docs/how-to/set-up-https-certificates" target="_blank" rel="noopener noreferrer">Follow Tailscale’s HTTPS guide ${icon("external")}</a></li><li><h3>Request the certificate</h3><p>Guided setup offers this when Tailscale is already signed in with HTTPS Certificates enabled. To do it yourself, run this from the launcher checkout, which the one-line installer keeps in <code>~/.local/share/hive/launcher</code>. The helper discovers this host’s Tailscale name and calls <code>tailscale cert</code>.</p><div class="modal-command"><pre tabindex="0"><code>sudo ./scripts/console-certificate.sh tailscale</code></pre><button type="button" data-copy-text="sudo ./scripts/console-certificate.sh tailscale" aria-label="Copy Tailscale certificate command">${icon("copy")}</button></div><p>It prints the HTTPS origin and writes <code>/etc/hive/tls/console.crt</code> and <code>/etc/hive/tls/console.key</code>. Enter that origin and those paths when Hive setup asks. Certificate names appear in public Certificate Transparency logs.</p></li><li><h3>Schedule renewal after installing</h3><p>Run this with the protected installation file setup created. Replace <code>FILE</code> with that path. It schedules weekly renewal and refreshes Hive’s ingress certificate; rerun it from the new checkout after upgrades.</p><div class="modal-command"><pre tabindex="0"><code>sudo ./scripts/console-certificate.sh schedule --config FILE</code></pre><button type="button" data-copy-text="sudo ./scripts/console-certificate.sh schedule --config FILE" aria-label="Copy certificate renewal command">${icon("copy")}</button></div></li></ol><div class="modal-footer"><p>Using your own DNS and certificate? <a href="/guides/hive.md#install">Follow the Hive installation guide</a>.</p><button class="button button-primary" type="button" data-close-tailscale>Back to Hive setup ${icon("arrow")}</button></div></dialog>
  <div class="sr-only" id="announce" role="status" aria-live="polite"></div>
`;

// Keep deployment information in the static HTML so it is available without JavaScript.
requiredElement("#main", HTMLElement, app).append(requiredElement("#deployment-notes", HTMLDivElement));

// Architecture: the diagram and the stacked map both carry .atlas-node; either selects a product.
function renderAtlas() {
  const p = projects[activeProject];
  requiredElement("#atlas-detail", HTMLDivElement).innerHTML = `<span class="detail-meta">SELECTED</span><div class="detail-body project-${activeProject}"><div class="detail-main">${icon(activeProject)}<h3>${p.name}</h3><p>${p.detail}</p><a href="#interface-${activeProject}">Explore ${p.name} ${icon("arrow")}</a></div><div class="detail-connections"><h4>How it connects</h4><ul class="detail-links">${p.connections.map(c => `<li><strong>${c.to}</strong><span>${c.how}</span></li>`).join("")}</ul></div></div>`;
  document.querySelectorAll<HTMLElement | SVGGElement>(".atlas-node").forEach(node => {
    const active = node.dataset.project === activeProject;
    node.classList.toggle("is-active", active);
    node.setAttribute("aria-pressed", String(active));
  });
}
document.querySelectorAll<HTMLElement | SVGGElement>(".atlas-node").forEach(node => {
  const select = () => {
    const project = node.dataset.project;
    if (!isProjectId(project)) return;
    activeProject = project;
    renderAtlas();
  };
  node.addEventListener("click", select);
  // The diagram's nodes are SVG groups with role="button": give them a button's keys.
  if (node instanceof SVGElement) node.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    select();
  });
});

projectOrder.forEach(id => {
  const captures = areas[id].captures;
  if (captures.length < 2) return;
  const panel = requiredElement(`#interface-${id}`, HTMLElement);
  panel.querySelectorAll<HTMLButtonElement>("[data-capture]").forEach(button => {
    button.addEventListener("click", () => {
      const capture = captures[Number(button.dataset.capture)];
      if (!capture) return;
      const img = requiredElement("img", HTMLImageElement, panel);
      img.src = captureSrc(capture);
      img.alt = capture.alt;
      panel.querySelectorAll<HTMLAnchorElement>(".capture-link, .capture-full-link").forEach(link => { link.href = captureSrc(capture); });
      requiredElement(".capture-name", HTMLElement, panel).textContent = capture.label;
      panel.querySelectorAll<HTMLButtonElement>("[data-capture]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    });
  });
});

const copyResets = new WeakMap<HTMLButtonElement, { original: string; timer: number }>();
async function copyText(button: HTMLButtonElement, value: string, feedback: { copiedHtml?: string; announcement?: string; failureText?: string; resetHtml?: string } = {}) {
  try {
    await navigator.clipboard.writeText(value);
    requiredElement("#announce", HTMLElement).textContent = feedback.announcement ?? "Command copied";
    // A second click while "Copied" shows must keep the first label, not capture "Copied" as the one to restore.
    const pending = copyResets.get(button);
    if (pending) window.clearTimeout(pending.timer);
    const original = pending?.original ?? feedback.resetHtml ?? button.innerHTML;
    button.innerHTML = feedback.copiedHtml ?? (button.querySelector("span") ? `${icon("check")}<span>Copied</span>` : icon("check"));
    const timer = window.setTimeout(() => { button.innerHTML = original; copyResets.delete(button); }, 2400);
    copyResets.set(button, { original, timer });
  } catch {
    if (feedback.failureText) button.textContent = feedback.failureText;
    requiredElement("#announce", HTMLElement).textContent = "Copy failed. Select the command text to copy it.";
  }
}
document.querySelectorAll<HTMLButtonElement>("[data-copy-text]").forEach(button => button.addEventListener("click", () => { void copyText(button, button.dataset.copyText!); }));

// Each installer's three ways to start it.
function renderWay(d: Deployment) {
  const index = activeWay[d.id];
  const item = d.ways[index] ?? d.ways[0];
  const panel = requiredElement(`#way-panel-${d.id}`, HTMLDivElement);
  requiredElement(".way-code", HTMLElement, panel).textContent = item.code;
  requiredElement(".way-note", HTMLParagraphElement, panel).innerHTML = item.note;
  panel.setAttribute("aria-labelledby", `way-${item.id}`);
  document.querySelectorAll<HTMLButtonElement>(`.way-tabs [data-kind="${d.id}"]`).forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
}
deployments.forEach(d => {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>(`.way-tabs [data-kind="${d.id}"]`));
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => { activeWay[d.id] = i; renderWay(d); });
    tab.addEventListener("keydown", event => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      activeWay[d.id] = next;
      renderWay(d);
      tabs[next]?.focus();
    });
  });
  requiredElement(`.way-copy[data-kind="${d.id}"]`, HTMLButtonElement).addEventListener("click", event => {
    if (event.currentTarget instanceof HTMLButtonElement) void copyText(event.currentTarget, (d.ways[activeWay[d.id]] ?? d.ways[0]).code);
  });
});

const tailscaleDialog = requiredElement("#tailscale-dialog", HTMLDialogElement);
let modalTrigger: HTMLElement | null = null;
document.querySelectorAll<HTMLButtonElement>("[data-open-tailscale]").forEach(button => button.addEventListener("click", () => {
  modalTrigger = button;
  tailscaleDialog.showModal();
  document.body.classList.add("modal-open");
}));
document.querySelectorAll<HTMLButtonElement>("[data-close-tailscale]").forEach(button => button.addEventListener("click", () => tailscaleDialog.close()));
tailscaleDialog.addEventListener("click", event => {
  const bounds = tailscaleDialog.getBoundingClientRect();
  if (event.target === tailscaleDialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) tailscaleDialog.close();
});
tailscaleDialog.addEventListener("keydown", event => {
  if (event.key !== "Tab") return;
  const focusable = Array.from(tailscaleDialog.querySelectorAll<HTMLElement>('a[href], button, [tabindex="0"]')).filter(el => !el.hasAttribute("disabled"));
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
tailscaleDialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  modalTrigger?.focus({ preventScroll: true });
});
tailscaleDialog.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(link => link.addEventListener("click", () => tailscaleDialog.close()));
// Preserve legacy interface and security deep links; every product is visible in the page.
function followProductHash() {
  if (location.hash === "#security") document.querySelector("#interface-cindertrace")?.scrollIntoView();
}
window.addEventListener("hashchange", followProductHash);

function renderDemo() {
  const d = demos[activeDemo];
  const s = d.steps[activeStep] ?? d.steps[0];
  const panel = requiredElement("#demo-panel", HTMLDivElement);
  panel.setAttribute("aria-labelledby", `tab-${activeDemo}`);
  panel.innerHTML = `<div class="demo-heading"><span class="mini-label">${d.kicker.toUpperCase()} / WALKTHROUGH</span><h3>${d.title}</h3><p>${d.intro}</p></div>
    <div class="requirements"><span>BEFORE YOU BEGIN</span><ul>${d.requires.map((item) => `<li>${item}</li>`).join("")}</ul></div>
    <div class="step-head"><span>STEP 0${activeStep + 1} / 0${d.steps.length}</span><div class="step-progress" aria-hidden="true">${d.steps.map((_, i) => `<i class="${i <= activeStep ? "done" : ""}"></i>`).join("")}</div></div>
    <div class="step-content"><h4>${s.title}</h4><p>${s.text}</p>${s.code ? `<div class="code-block"><div class="code-top"><span>${s.kind === "address" ? "BROWSER ADDRESS" : "HOST TERMINAL"}</span><button type="button" class="copy-command" aria-label="Copy ${s.kind === "address" ? "address" : "command"} for ${s.title}">${icon("copy")} Copy</button></div><pre tabindex="0" aria-label="${s.kind === "address" ? "Address" : "Commands"} for ${s.title}"><code></code></pre></div>` : ""}${s.note ? `<p class="step-note"><strong>Keep in mind</strong> ${s.note}</p>` : ""}</div>
    <div class="demo-controls"><button type="button" class="step-button" data-direction="prev" ${activeStep === 0 ? "disabled" : ""}>← Previous</button><span>${activeStep + 1} of ${d.steps.length}</span><button type="button" class="step-button next" data-direction="next" ${activeStep === d.steps.length - 1 ? "disabled" : ""}>Next step →</button></div><a class="guide-link" href="${d.guide}" target="_blank" rel="noopener noreferrer">Continue with the ${d.guideLabel} ${icon("external")}</a>`;
  const code = panel.querySelector("pre code");
  if (code && s.code) code.textContent = s.code;
  panel.querySelector<HTMLButtonElement>(".copy-command")?.addEventListener("click", event => {
    if (!s.code || !(event.currentTarget instanceof HTMLButtonElement)) return;
    void copyText(event.currentTarget, s.code, {
      copiedHtml: `${icon("check")} Copied`,
      announcement: `${s.title} ${s.kind === "address" ? "address" : "command"} copied`,
      failureText: "Select text to copy",
      resetHtml: `${icon("copy")} Copy`,
    });
  });
  panel.querySelectorAll<HTMLButtonElement>("[data-direction]").forEach(button =>
    button.addEventListener("click", () => {
      activeStep += button.dataset.direction === "next" ? 1 : -1;
      renderDemo();
      panel.focus({ preventScroll: true });
    }),
  );
  document.querySelectorAll<HTMLButtonElement>('.demo-tabs [role="tab"]').forEach(button => {
    const active = button.dataset.demo === activeDemo;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
}

document.querySelectorAll<HTMLButtonElement>('.demo-tabs [role="tab"]').forEach(button => {
  button.addEventListener("click", () => {
    const demo = button.dataset.demo;
    if (!isDemoId(demo)) return;
    activeDemo = demo;
    activeStep = 0;
    renderDemo();
  });
  button.addEventListener("keydown", event => {
    if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const demo = button.dataset.demo;
    if (!isDemoId(demo)) return;
    const current = demoOrder.indexOf(demo);
    const next = event.key === "Home" ? 0 : event.key === "End" ? demoOrder.length - 1
      : (current + (["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : -1) + demoOrder.length) % demoOrder.length;
    activeDemo = demoOrder[next] ?? demoOrder[0];
    activeStep = 0;
    renderDemo();
    document.querySelector<HTMLButtonElement>(`#tab-${activeDemo}`)?.focus();
  });
});
renderAtlas();
deployments.forEach(renderWay);
renderDemo();
requestAnimationFrame(followProductHash);
