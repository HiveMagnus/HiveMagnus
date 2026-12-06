import { icon } from "./icons";
import { HIVE_SUITE_VERSION, pin } from "./release";

// Homepage content. Every claim here is checked against the owning repository at its release tag
// (see AGENTS.md and docs/agent-guides.md); the guides in public/guides/ carry the sources.

export type ProjectId =
  | "hive" | "hivexui" | "oathweave"
  | "emberpath" | "hivemem" | "hiveskills" | "emberfold"
  | "ardent" | "lucent" | "ardentstudio"
  | "magnus" | "embermend" | "cindertrace" | "chattermost";

export type Project = {
  name: string;
  /** Three words for labels and the guide list. */
  role: string;
  /** One line for the diagram and the stack list. */
  job: string;
  /** The paragraph in the architecture detail panel. */
  detail: string;
  href: string;
  guide: string;
  connections: { to: string; how: string }[];
  /** How to use the product without the rest of the suite, or how it joins an installation. */
  alone: { label: string; code?: string; text: string };
};

export const projects: Record<ProjectId, Project> = {
  hive: {
    name: "Hive",
    role: "Install · upgrade · recover",
    job: "Installs and upgrades the whole stack from a signed release",
    detail:
      "Hive is the Bash installer and controller. <code>hive.sh</code> deploys signed, digest-pinned releases to one or more hosts, then handles upgrades, backups and restore rehearsals. Every installation also runs a mandatory Hive Registry: its own install catalog and lookup API, which is separate from the HiveSkills registry.",
    href: "https://github.com/HiveMagnus/Hive",
    guide: "/guides/hive.md",
    connections: [
      { to: "Oathweave / Emberpath / HiveMem / HiveSkills", how: "the core profile; each keeps its own data and credentials" },
      { to: "HiveXUI", how: "static browser UI behind the HTTPS ingress Hive assembles" },
      { to: "Hive Registry", how: "what this installation offers and runs: written by hive.sh, read through /api/registry" },
      { to: "Magnus / Cindertrace / ChatterMost / Emberfold", how: "added by the full or custom profile" },
      { to: "Embermend / Ardent Project Studio", how: "optional products; Embermend requires compatible Magnus" },
      { to: "External inference", how: "verified endpoints and protected references; no model or runtime provisioning" },
    ],
    alone: { label: "Install", code: "curl -fsSL https://hivemagnus.com/install.sh | bash", text: "Needs only Bash, jq, OpenSSL and Docker Compose on the controller; guided setup offers to install them." },
  },
  hivexui: {
    name: "HiveXUI",
    role: "Browser UI · one sign-in",
    job: "One browser UI for every product you install",
    detail: "The single browser UI of a Hive installation: fleet, identity, models, memory, skills, security, chat and team projects in one shell, with sections only for the products you installed. It is a static TypeScript and React application with a dark and a light theme and no backend of its own. Every call goes to the owning product's API with your own credentials.",
    href: "https://github.com/HiveMagnus/HiveXUI",
    guide: "/guides/hivexui.md",
    connections: [
      { to: "Oathweave", how: "one sign-in and resource-specific access" },
      { to: "Product APIs", how: "same-origin HTTPS ingress; no database access or signing keys" },
      { to: "Magnus", how: "the fleet pages, as the module at /fleet" },
      { to: "Ardent Project Studio", how: "the Studio section, a fullscreen page at /studio, with the Cognitive Lab for Lucent" },
    ],
    alone: { label: "In the suite", text: "Hive serves it behind the HTTPS ingress. Its local mode serves a single product, such as Cindertrace on its own." },
  },
  oathweave: {
    name: "Oathweave",
    role: "Identity · access · enrollment",
    job: "One sign-in, and explicit access to each product",
    detail: "Identity and access management: OAuth 2.0 and OpenID Connect, role-based access, MFA and passkeys, service identities and an append-only audit trail. Product accounts link explicitly by issuer and subject. Each receiving API validates its own audience and permissions; identities are never merged by email.",
    href: "https://github.com/HiveMagnus/Oathweave",
    guide: "/guides/oathweave.md",
    connections: [
      { to: "HiveXUI", how: "public clients with Authorization Code and PKCE; browser tokens stay in memory" },
      { to: "Product APIs", how: "independent resource authorization and explicit account links" },
      { to: "Magnus", how: "identity mappings; approved host changes remain Magnus jobs" },
    ],
    alone: { label: "In your service", code: "npm i @hivemagnus/hive-iam-sdk", text: "Verify Oathweave tokens and enforce roles in a Node.js or Hono service." },
  },
  emberpath: {
    name: "Emberpath",
    role: "Models · routing · telemetry",
    job: "One OpenAI-compatible endpoint in front of your models",
    detail: "An OpenAI-compatible model gateway with a separate administration API. Clients talk to one endpoint; Emberpath picks an upstream provider, fails over when it is safe to, enforces per-key quotas and records a trace for every request. A request can also ask for optional cognitive signals, such as token log probabilities and sample agreement, each with its provenance. Administrators sign in through Oathweave in the browser. Inference services stay external: it routes to them and never installs or manages them.",
    href: "https://github.com/HiveMagnus/Emberpath",
    guide: "/guides/emberpath.md",
    connections: [
      { to: "HiveXUI", how: "models, providers, tests and traces through its administration API" },
      { to: "Oathweave", how: "resource-specific suite access; native API keys remain separate" },
      { to: "Ardent agents", how: "a client key per agent whose model is an Emberpath alias" },
      { to: "External inference", how: "OpenAI-compatible and native provider protocols" },
    ],
    alone: { label: "On its own", code: "https://localhost:4020/v1", text: "Run its container and point any OpenAI-compatible client at this address." },
  },
  hivemem: {
    name: "HiveMem",
    role: "Memory · retrieval · workspaces",
    job: "Long-term memory that stays within its workspace",
    detail: "Long-term memory for agents, backed by Qdrant: storage and retrieval, sessions, a knowledge graph, consolidation, webhooks and per-account workspace access. Native SDKs and the Hermes memory provider share one REST API. Its credentials and backups stay independent of model routing.",
    href: "https://github.com/HiveMagnus/HiveMem",
    guide: "/guides/hivemem.md",
    connections: [
      { to: "HiveXUI", how: "memory, workspace and operation workflows through scoped APIs" },
      { to: "Ardent / Hermes", how: "separate workspace-scoped memory credentials" },
      { to: "Lucent", how: "private projections of an agent's development records" },
      { to: "Oathweave", how: "explicit identity links and resource authorization" },
    ],
    alone: { label: "In your agent", code: "npm i @hivemagnus/hivemem-sdk", text: "TypeScript client for its REST memory API; a Python SDK is in the repository." },
  },
  hiveskills: {
    name: "HiveSkills",
    role: "Skills registry · archives · assignments",
    job: "Reviewed, immutable skills, distributed to agents",
    detail: "The skills registry for agents: a digest-verified archive API with immutable releases, channels, assignments and audited distribution. It is unrelated to the Hive Registry, which catalogs one installation. Approved host deployment runs through Magnus jobs and agents.",
    href: "https://github.com/HiveMagnus/HiveSkills",
    guide: "/guides/hiveskills.md",
    connections: [
      { to: "HiveXUI", how: "catalogue, archive and assignment administration" },
      { to: "Magnus", how: "approved host deployment execution" },
      { to: "Agents", how: "authenticated manifests and immutable archive distribution" },
    ],
    alone: { label: "In the suite", text: "Part of Hive's core profile, as a digest-pinned image with its screens in HiveXUI." },
  },
  emberfold: {
    name: "Emberfold",
    role: "Context · continuity",
    job: "Fits the right context into the next model turn",
    detail: "A portable context engine with a TypeScript library, CLI, HTTP service and Hermes plugin. It has no HiveXUI section. Ardent uses its library for context fitting while retaining its own authoritative history, and it reports which sources reached the model.",
    href: "https://github.com/HiveMagnus/Emberfold",
    guide: "/guides/emberfold.md",
    connections: [
      { to: "Ardent", how: "pinned library for context fitting; the HTTP service is optional" },
      { to: "Lucent", how: "the record of which sources were fitted into a request" },
      { to: "Hermes Agent", how: "standard context-engine plugin" },
    ],
    alone: { label: "In your agent loop", code: "npm i @hivemagnus/emberfold", text: "Fit context to a token budget, with protected spans kept intact." },
  },
  ardent: {
    name: "Ardent",
    role: "Agent runtime · tasks · tools",
    job: "A durable runtime where your agents do their work",
    detail: `A headless agent runtime with durable tasks, typed tools, scheduled jobs and a task journal. Run it on its own or let Magnus manage it on fleet hosts. It uses a pinned Emberfold library for context fitting, can connect to HiveMem and ChatterMost, and takes plugins such as Lucent. Hive ${HIVE_SUITE_VERSION} ships no Ardent container: the Magnus host agent stages the pinned package, Magnus installs it, and <code>hive.sh ardent setup</code> creates a first assistant profile through Magnus.`,
    href: "https://github.com/HiveMagnus/Ardent",
    guide: "/guides/ardent.md",
    connections: [
      { to: "Magnus", how: "optional installation and management on fleet hosts" },
      { to: "Emberfold", how: "bundled library for context fitting; no HTTP service required" },
      { to: "Lucent", how: "optional extension through the plugin interface" },
      { to: "HiveMem / ChatterMost", how: "optional scoped memory and Mattermost chat channels" },
      { to: "Model providers", how: "external OpenAI-compatible inference or Codex App Server" },
      { to: "Ardent Project Studio", how: "optional team projects for several agents, through Magnus" },
    ],
    alone: { label: "On its own", code: "npm i -g @hivemagnus/ardent", text: "Then <code>ardent init</code>, connect a model and <code>ardent chat</code>. No other product required." },
  },
  lucent: {
    name: "Lucent",
    role: "Cognition · studies · safety screen",
    job: "Studies how an agent reasons, and tests it before trusting it",
    detail: "An optional Ardent extension for studying how an agent selects evidence, testing its predictions, and carrying a scoped belief into a later task. It starts in <code>off</code> and you raise its mode one step at a time. Ardent owns the task journal and the policy pointer; HiveMem stores private projections of development records. Any strategy the agent writes for itself passes a safety screen or waits for an operator.",
    href: "https://github.com/HiveMagnus/Lucent",
    guide: "/guides/lucent.md",
    connections: [
      { to: "Ardent", how: "a plugin: model-boundary observations, one bounded regulation per step, scheduled reflection" },
      { to: "Magnus", how: "offers the reviewed package in New Agent and checks its integrity and package-tree digest" },
      { to: "Ardent Project Studio / HiveXUI", how: "the Cognitive Lab: studies, beliefs, the safety review queue, mode and rollback" },
      { to: "HiveMem", how: "private projections of development records" },
      { to: "Emberfold", how: "which sources reached the model, for attention fidelity" },
    ],
    alone: { label: "On an Ardent profile", code: "plugins:\n  - '@hivemagnus/lucent'", text: "Needs Ardent 3.8.0 or later. In the suite, select Enable Lucent in New Agent instead." },
  },
  ardentstudio: {
    name: "Ardent Project Studio",
    role: "Team projects · rooms · review",
    job: "Puts a team of agents on one project, with review",
    detail: "Team projects for Ardent agents: team assignment, the conversation room and deliverable review, as the Studio section of HiveXUI. Its Cognitive Lab area is the operator's view of Lucent. It is an optional suite product that needs Magnus with an Ardent agent, HiveMem and Oathweave, and Magnus stays the only path from a project to its agents.",
    href: "https://github.com/HiveMagnus/ArdentStudio",
    guide: "/guides/ardent-studio.md",
    connections: [
      { to: "HiveXUI", how: "the Studio section, a fullscreen page at /studio" },
      { to: "Magnus", how: "the only path from team projects to Ardent agents" },
      { to: "HiveMem", how: "a workspace for each project" },
      { to: "Lucent", how: "the Cognitive Lab area, through Magnus's allow-listed relay" },
      { to: "Oathweave", how: "sign-in and scoped project, template and review permissions" },
    ],
    alone: { label: "In the suite", code: "./hive.sh add ardentstudio", text: "An optional Hive product. Guided setup suggests it with the full profile, and this adds it to a running installation." },
  },
  magnus: {
    name: "Magnus",
    role: "Fleet · operations · hosts",
    job: "Sees and operates the hosts where your agents live",
    detail:
      "Fleet inventory, jobs, skills, rollouts and audit for Linux hosts. In a Hive installation its browser pages are the Magnus section of HiveXUI, signed in through Oathweave. It can install and manage Ardent, a separate agent runtime, on fleet hosts, and offers the reviewed Lucent extension when you create an agent. The web terminal is a separate gateway requiring step-up, off unless you deploy it.",
    href: "https://github.com/HiveMagnus/Magnus",
    guide: "/guides/magnus.md",
    connections: [
      { to: "Ardent", how: "installs the pinned runtime package and manages it on fleet hosts" },
      { to: "Lucent", how: "installs the reviewed extension, and relays the Cognitive Lab's allow-listed routes" },
      { to: "HiveXUI", how: "the fleet pages, through an allowlist of browser routes" },
      { to: "Ardent Project Studio", how: "the only path from team projects to Ardent agents" },
      { to: "Fleet gateway", how: "holds the restricted SSH key for the optional web terminal" },
      { to: "Oathweave / Emberpath / HiveMem", how: "optional sign-in, model routing and shared memory" },
      { to: "Cindertrace", how: "optional observations, fleet context, and approved host response" },
      { to: "Embermend", how: "required execution boundary for independently authorized remediation" },
    ],
    alone: { label: "On its own", code: "npx @hivemagnus/magnus init", text: "The fleet manager and its own console on one host, without Hive." },
  },
  embermend: {
    name: "Embermend",
    role: "Hardening · remediation · verification",
    job: "Turns security findings into reviewed, verified changes",
    detail: "Continuous hardening and vulnerability remediation for Magnus-managed hosts and applications. Embermend records findings, evidence, recommendations, decisions and verification; Magnus owns enrollment, bounded execution and receipts. Source fixes, published images, deployed fixes and operational health stay separate. Available as an optional product from Hive 3.2.2 with compatible Magnus. Production automation starts disabled.",
    href: "https://github.com/HiveMagnus/Embermend",
    guide: "/guides/embermend.md",
    connections: [
      { to: "Magnus", how: "required capability admission, isolated workers, execution ownership and receipts" },
      { to: "HiveXUI / Oathweave", how: "recommendations and decisions using scoped product access" },
      { to: "Ardent", how: "typed investigation and planning tools; no self-approval" },
      { to: "External inference", how: "approved Codex or Claude local CLI, llama.cpp, or OpenAI-compatible model endpoint" },
      { to: "Cindertrace / ChatterMost / HiveMem / HiveSkills", how: "optional context and notifications" },
    ],
    alone: { label: "In the suite", text: "An optional Hive product that requires compatible Magnus. Choose it in guided setup; it is off by default." },
  },
  cindertrace: {
    name: "Cindertrace",
    role: "Security · cases · evidence",
    job: "Turns security observations into an investigation",
    detail:
      "Correlated cases, hashed evidence, investigations, policies and audit. In a Hive installation it is a section of HiveXUI, signed in through Oathweave. It also runs on its own with its local administrator sign-in, served through HiveXUI in local mode, then optionally connects Magnus fleet context and approved response. A separate disposable lab lets people and agents revise an investigation as evidence arrives.",
    href: "https://github.com/HiveMagnus/Cindertrace",
    guide: "/guides/cindertrace.md",
    connections: [
      { to: "HiveXUI", how: "the suite's security section, using resource tokens" },
      { to: "Oathweave / Emberpath", how: "optional sign-in and scoped identity and routing security metadata" },
      { to: "Magnus", how: "optional fleet context and execution of explicitly approved host responses" },
      { to: "Configured sources", how: "signed observations from endpoint, network, identity, and application adapters" },
    ],
    alone: { label: "On its own", code: "npm run init && docker compose up --build -d", text: "From a clone at a release tag: its API, datastores and HiveXUI in local mode, with a local administrator." },
  },
  chattermost: {
    name: "ChatterMost",
    role: "Conversation · channels",
    job: "A self-hosted place for people and agents to talk",
    detail:
      "A Mattermost-compatible chat backend for channels, direct messages, threads, and agent conversations. In a Hive installation its browser interface is a section of HiveXUI. The official Mattermost mobile and desktop apps connect directly, and the product keeps a small web UI that the desktop app loads and recovery relies on. Background mobile push and calls are not implemented.",
    href: "https://github.com/HiveMagnus/ChatterMost",
    guide: "/guides/chattermost.md",
    connections: [
      { to: "HiveXUI", how: "an explicitly linked identity exchanged for a short native session" },
      { to: "Hermes Agent", how: "documented setup through its Mattermost gateway" },
      { to: "Ardent", how: "optional Mattermost channel, configured in the Ardent profile" },
    ],
    alone: { label: "On its own", text: "A versioned Compose bundle with a manager for setup, start and upgrades. Verify the archive, then run setup." },
  },
};

export function isProjectId(value: string | undefined): value is ProjectId {
  return value !== undefined && Object.hasOwn(projects, value);
}

// The stack, told bottom-up: what holds it together, what an agent needs, the agents, and what runs them.
export type Layer = { id: string; title: string; lede: string; products: [ProjectId, ...ProjectId[]] };
export const layers: [Layer, ...Layer[]] = [
  { id: "foundation", title: "The foundation", lede: "Install it, sign in to it, see it. Three products hold every installation together.", products: ["hive", "hivexui", "oathweave"] },
  { id: "resources", title: "What an agent needs", lede: "Models to call, memory to keep, skills to use and the right context in each request.", products: ["emberpath", "hivemem", "hiveskills", "emberfold"] },
  { id: "agents", title: "The agents", lede: "A runtime that keeps going, a way to study how it reasons, and a room for agents to work as a team.", products: ["ardent", "lucent", "ardentstudio"] },
  { id: "operations", title: "Run it and keep it safe", lede: "Operate the hosts, fix what security finds with a person deciding, and talk to your agents.", products: ["magnus", "embermend", "cindertrace", "chattermost"] },
];
export const projectOrder: ProjectId[] = layers.flatMap(layer => layer.products);

// What the stack is for, told as outcomes. Each product link jumps to its section.
export type UseCase = { icon: string; title: string; story: string; uses: ProjectId[] };
export const useCases: UseCase[] = [
  { icon: "ardent", title: "Assistants that keep going", story: "Ardent journals every task, runs scheduled jobs and resumes after a restart. After a full install, <code>./hive.sh ardent setup</code> creates your first assistant, with its own memory.", uses: ["ardent", "magnus", "hivemem", "chattermost"] },
  { icon: "emberpath", title: "One endpoint for every model", story: "Point any OpenAI-compatible client at Emberpath, in front of hosted providers, Ollama, llama.cpp or vLLM. It routes, fails over before the first token, enforces per-key quotas and traces every request.", uses: ["emberpath", "oathweave"] },
  { icon: "hivemem", title: "Memory and context that last", story: "Long-term memory lives in workspaces with their own access rules, and the right context is fitted into each model turn within its token budget.", uses: ["hivemem", "emberfold"] },
  { icon: "hiveskills", title: "Skills you reviewed first", story: "Publish immutable, digest-verified skill releases, promote them through channels and roll them out to hosts as audited jobs.", uses: ["hiveskills", "magnus"] },
  { icon: "magnus", title: "A fleet, not one pet server", story: "Inventory Linux hosts, then run jobs, agent rollouts and audit across them. Each host agent enrolls once with a one-time token and keeps its own key.", uses: ["magnus", "hivexui"] },
  { icon: "ardentstudio", title: "A team of agents on a project", story: "Give several Ardent agents a shared project, a conversation room and a review step for what they deliver. Each project gets its own memory workspace.", uses: ["ardentstudio", "ardent", "magnus", "hivemem"] },
  { icon: "lucent", title: "Evidence of how an agent reasons", story: "Lucent runs controlled studies on your own model: forecasts committed before the answers, held-out tests, and a safety screen for any strategy the agent writes for itself.", uses: ["lucent", "ardent", "ardentstudio"] },
  { icon: "cindertrace", title: "Security with a person deciding", story: "Correlate signed observations into cases with hashed evidence. A response approval binds the exact plan, expires after ten minutes and is used once. Remediation policies start disabled.", uses: ["cindertrace", "embermend", "magnus"] },
];

export const proofPoints: { icon: string; title: string; text: string }[] = [
  { icon: "signed", title: "Signed releases", text: "Every image is pinned by digest, and the installer refuses what it cannot verify." },
  { icon: "emberpath", title: "Your models", text: "Hosted APIs, Ollama, llama.cpp or vLLM. Inference stays outside the stack, where you run it." },
  { icon: "pieces", title: "Separate pieces", text: "Each product has its own repository, releases and API. Start with one." },
  { icon: "person", title: "People decide", text: "Approvals bind an exact plan, and automation that changes things starts off." },
];

// The install: three ways to start it, what it does, and what comes after.
export const installScriptUrl = "https://hivemagnus.com/install.sh";
export const installCommand = `curl -fsSL ${installScriptUrl} | bash`;
export type InstallWay = { id: string; label: string; code: string; note: string };
export const installWays: [InstallWay, ...InstallWay[]] = [
  { id: "one-line", label: "One line", code: installCommand, note: "Fetches the newest signed release, verifies it and opens guided setup. It asks before it installs anything." },
  { id: "inspect", label: "Read it first", code: `curl -fsSL ${installScriptUrl} -o install.sh\nless install.sh\nbash install.sh`, note: "The script is about two hundred lines of Bash. Read it, then run the copy you read." },
  { id: "clone", label: "From a clone", code: "git clone https://github.com/HiveMagnus/Hive.git hive && cd hive && ./hive.sh --release latest", note: "The manual install. The script starts from a release tag instead and checks its signature against the publisher key it pins before it runs anything. Replace <code>latest</code> with an exact version to choose it." },
];
export const installSteps: { title: string; text: string }[] = [
  { title: "Fetches a signed release", text: "Clones the newest release tag of <code>github.com/HiveMagnus/Hive</code> into <code>~/.local/share/hive/releases</code> and runs nothing from it until the publisher key pinned in the script has signed its manifest and the manifest pins exactly its controller. If git is missing, it asks before installing it with apt." },
  { title: "Prepares the host, with consent", text: "Guided setup lists what the host still needs, such as Docker Engine and Compose, and applies it with sudo only when you agree." },
  { title: "Verifies the release", text: "Resolves the latest published release, then checks its signed manifest and the controller's digest before running it." },
  { title: "Shows a plan, then installs", text: "Asks for a name, an HTTPS address and a profile. Choose <code>full</code>, review the plan and confirm. Nothing is installed before that." },
];
export const afterInstall: { title: string; text: string; code?: string }[] = [
  { title: "Sign in", text: "Open HiveXUI at your HTTPS address with the initial login. Create your own account in Oathweave with the IAM Administrator role, then give it access to every installed product.", code: "./hive.sh admin-access setup" },
  { title: "Add hosts and an assistant", text: "If you gave setup a port for host agents, accept the Magnus host agent it offers. Add more hosts with <code>./hive.sh magnus-agent install</code>, then create a first assistant. HiveXUI's setup checklist shows what still needs a person.", code: "./hive.sh ardent setup" },
  { title: "Keep it current", text: "Move to each new signed release with <code>./hive.sh upgrade</code>. Take backups, rehearse restores on a disposable copy, and let a single-host installation prune old backups daily." },
];

export type DevPiece = { code: string; title: string; text: string; href: string; label: string };
export const developerPieces: DevPiece[] = [
  { title: "An agent runtime", code: "npm i -g @hivemagnus/ardent", text: "Headless, with a management API, A2A, scheduled jobs and plugins.", href: "/guides/ardent.md", label: "Ardent guide" },
  { title: "A model gateway", code: "https://localhost:4020/v1", text: "Point any OpenAI-compatible client at Emberpath and let it route, fail over and trace.", href: "/guides/emberpath.md", label: "Emberpath guide" },
  { title: "Agent memory", code: "npm i @hivemagnus/hivemem-sdk", text: "TypeScript client for HiveMem's REST memory API; a Python SDK is in its repository.", href: "/guides/hivemem.md", label: "HiveMem guide" },
  { title: "Token verification", code: "npm i @hivemagnus/hive-iam-sdk", text: "Verify Oathweave tokens and enforce roles in a Node.js or Hono service. Oathweave speaks OAuth 2.0 and OpenID Connect.", href: "/guides/oathweave.md", label: "Oathweave guide" },
  { title: "Context fitting", code: "npm i @hivemagnus/emberfold", text: "Fit context to a token budget inside your own agent loop, with protected spans kept intact.", href: "/guides/emberfold.md", label: "Emberfold guide" },
  { title: "A fleet manager", code: "npx @hivemagnus/magnus init", text: "Run Magnus and its own console on one host, without Hive.", href: "/guides/magnus.md", label: "Magnus guide" },
  { title: "A shared server kit", code: "npm i @hivemagnus/hive-common", text: "What the suite's services share: Oathweave token verification, the error envelope, health, request context, the Hive Registry client, logging and events.", href: "https://github.com/HiveMagnus/HiveCommon#readme", label: "HiveCommon README" },
  { title: "A DOCX codec", code: "npm i @hivemagnus/canvas-word-codec", text: "Convert DOCX to a validated Word exchange document and back, headless; its sibling engine renders and edits it on a canvas (MIT forks of canvas-editor).", href: "https://github.com/HiveMagnus/canvas-word#readme", label: "canvas-word README" },
];

// Real synthetic captures from HiveXUI, the single browser UI, and drawn figures for the products without one.
export type Capture = { label: string; file: string; alt: string };
export type Area = { title: string; copy: string; points: string[]; captures: Capture[]; extra?: string };
const fleetCaptures: [Capture, Capture, Capture] = [
  { label: "Overview", file: "fleet-overview", alt: "HiveXUI fleet overview with a radar of nineteen synthetic nodes, gauges and recent commands" },
  { label: "Fleet map", file: "fleet-map", alt: "HiveXUI fleet map showing synthetic nodes grouped by documentation subnet" },
  { label: "Mission control", file: "fleet-mission", alt: "HiveXUI mission control showing fleet posture, dependency health and synthetic fleet figures" },
];
export const areas: Record<ProjectId, Area> = {
  hive: {
    captures: [{ label: "Installation", file: "hive-overview", alt: "HiveXUI installation overview showing seven synthetic products passing their readiness checks" }],
    title: "One command in. Signed releases after.",
    copy: "A Bash controller with no Node or Python runtime of its own. It installs a tested set of products from a signed manifest, then plans, upgrades, backs up and rehearses restores for the whole installation.",
    points: ["Core, full or custom profiles, on one host or several", "Backups, restore rehearsals and rollback", "Add or remove an optional product later"],
    extra: '<p class="interface-limit">The image is Hive\'s section of HiveXUI, which checks that each installed product answers. The Hive Registry has no screen there. Use <code>hive.sh registry</code>, or the read-only lookups at <code>/api/registry</code>.</p>',
  },
  hivexui: {
    captures: [{ label: "Command palette", file: "palette", alt: "HiveXUI command palette listing screens across products" }],
    title: "One shell. Your own credentials.",
    copy: "Press Ctrl or Cmd + K to reach any screen you can use. Sections appear only for installed products, in a dark or a light theme that follows your system.",
    points: ["No backend, database access or signing keys", "Access tokens stay in memory", "Each call goes to the owning product's API"],
    extra: '<p class="interface-limit">HiveXUI\'s README tracks the workflows still under acceptance. Synthetic screenshots do not establish backend authorization or workflow parity.</p>',
  },
  oathweave: {
    captures: [{ label: "Users", file: "identity", alt: "HiveXUI identity directory listing synthetic example.com users with roles and status" }],
    title: "One sign-in. Explicit links.",
    copy: "Users, roles, clients, service accounts, sessions and audit, alongside the identity that signs you in to everything else.",
    points: ["Use PKCE and resource audiences", "Manage MFA, passkeys and recovery", "Link accounts by issuer and subject, never by email"],
  },
  emberpath: {
    captures: [{ label: "Traces", file: "models", alt: "HiveXUI request traces showing synthetic model requests, outcomes and status codes" }],
    title: "Routing has one owner.",
    copy: "Providers, routing rules, tests, client keys and a trace for every request. The inference services themselves stay external.",
    points: ["Manage providers and aliases", "Apply quotas and inspect traces", "Keep model and memory endpoints distinct"],
  },
  hivemem: {
    captures: [{ label: "Memories", file: "memories", alt: "HiveXUI memory page showing synthetic memory records, sessions and agents" }],
    title: "Memory stays with its workspace.",
    copy: "Search and create memories, then open sessions, webhooks, graph evidence, conflicts, consolidation and the reasoning queue.",
    points: ["Control workspace access", "Inspect consolidation and queued work", "Retain independent storage and backups"],
  },
  hiveskills: {
    captures: [{ label: "Skills", file: "skills", alt: "HiveXUI skills catalogue listing synthetic skills with their descriptions" }],
    title: "Review, assign, distribute.",
    copy: "Versioned archives, channels and assignments. This is the skills registry; approved host execution belongs to Magnus.",
    points: ["Keep release archives immutable", "Distribute scoped pull manifests", "Track deployment outcomes through jobs"],
  },
  emberfold: {
    captures: [],
    title: "Bring the right context forward.",
    copy: "Fit context to the next model turn with a portable library, CLI, optional HTTP service or Hermes plugin. Ardent uses the library directly and keeps its own authoritative history.",
    points: ["Fit a context window’s token budget", "Preserve protected source spans", "Use it inside or outside the suite"],
    extra: "<p>Emberfold is a context engine with no HiveXUI screen. The figure is an excerpt from a real CLI dry run using synthetic input.</p>",
  },
  ardent: {
    captures: [fleetCaptures[2]],
    title: "An agent that can keep going.",
    copy: "Durable tasks, typed tools, scheduled jobs and a journal of every run. Ardent works on its own or under Magnus management, with Emberfold context fitting built in.",
    points: ["Run tasks, tools and scheduled jobs", "Connect optional memory and chat", "Install from npm or through Magnus"],
    extra: `<p>Ardent is headless. The image shows Magnus mission control in HiveXUI, where its host is managed. Hive ${HIVE_SUITE_VERSION} does not include an Ardent container: the Magnus host agent stages the pinned Ardent package (${pin("ardent")} in this release), and Magnus installs and updates it.</p>`,
  },
  lucent: {
    captures: [],
    title: "Measure it before you trust it.",
    copy: "Lucent treats an agent's reasoning as something to test. A study commits forecasts before the answers, compares a candidate strategy with a baseline on held-out packets, and promotes it only if it wins without regressions.",
    points: ["Starts off; four modes, raised one step at a time", "Agent-written strategies pass a safety screen or wait for an operator", "Evidence is append-only, in the profile's own journal"],
    extra: '<p>Lucent 0.3 is young. Its <a href="https://github.com/HiveMagnus/Lucent/blob/v0.3.2/ACCEPTANCE.md">acceptance ledger</a> separates what has run live from what has fixture coverage only, and much of the monitoring of ordinary tasks is in the second group. The figure is a drawing of the four modes, not a screen capture.</p>',
  },
  ardentstudio: {
    captures: [],
    title: "A project room for your agents.",
    copy: "Assign a team of Ardent agents to a project, follow their conversation in the room and review what they deliver before it ships. Studio is a fullscreen section of HiveXUI.",
    points: ["Agents are reached only through Magnus", "A HiveMem workspace for each project", "The Cognitive Lab sits beside Team, Room and Agents"],
    extra: "<p>Studio needs Magnus with at least one Ardent agent, HiveMem and Oathweave. The figure is a drawing of its four areas, not a screen capture.</p>",
  },
  magnus: {
    captures: fleetCaptures,
    title: "Know your fleet.",
    copy: "Magnus's browser pages are this section of HiveXUI, at /fleet: move from host inventory to the jobs, agents, and rollouts running across it.",
    points: ["Review host health and the fleet map", "Operate jobs and managed agents", "Inspect changes in the audit log"],
    extra: `<div class="response-note"><h4>The web terminal stays off.</h4><p>It runs through a separate fleet gateway that holds the SSH key, so neither the browser nor the Magnus API does. Until you deploy it, HiveXUI offers no terminal. Opening one needs an ADMIN link, the terminal permission, identity verified in the last five minutes and an approved host key.</p><a href="https://github.com/HiveMagnus/Magnus/tree/main/services/fleet-gateway" target="_blank" rel="noopener noreferrer">Fleet gateway security model ${icon("external")}</a></div>`,
  },
  embermend: {
    captures: [{ label: "Recommendations", file: "embermend-recommendations.png", alt: "HiveXUI Embermend showing a synthetic recommendation awaiting a decision, distinct source and runtime outcomes, and supporting evidence" }],
    title: "Explain. Decide. Verify.",
    copy: "Review a proposed change and its impact, then follow authorized work to independently verified outcomes. Evidence and historical uncertainty remain available when work pauses or needs recovery.",
    points: ["Review the exact revision before dispatch", "Keep source, deployment and health evidence distinct", "Preserve unknown outcomes without replaying changes"],
    extra: '<p class="interface-limit">The image is a synthetic documentation example. Production rollout begins with scoped assessment; mutation policies remain disabled until explicitly granted. Supported reference journeys and remaining coverage are documented in <a href="https://github.com/HiveMagnus/Embermend/blob/main/docs/ACCEPTANCE.md">the acceptance ledger</a>.</p>',
  },
  cindertrace: {
    captures: [
      { label: "Overview", file: "cindertrace-overview", alt: "HiveXUI security overview showing synthetic open cases, confidence and source posture" },
      { label: "Investigation", file: "cindertrace-case", alt: "HiveXUI synthetic case showing the evidence braid, affected entities, and recommended investigation" },
    ],
    title: "Follow the evidence.",
    copy: "Connect security observations to a case, preserve evidence, and revise hypotheses, signed in through Oathweave like every other section.",
    points: ["Correlate signed observations", "Compare revisions as evidence arrives", "Keep containment under human approval"],
    extra: `<div class="response-note"><h4>The lab runs apart from the suite.</h4><p>The investigation lab is a separate disposable installation with synthetic evidence. It forbids external identity and integrations, so it serves HiveXUI in local mode with its own local login and is not reached through a suite installation. Containment there is a human-approved simulation.</p><a href="/guides/cindertrace.md#try-the-evolving-investigation-lab">Try the disposable investigation lab ${icon("arrow")}</a></div><div class="response-note" id="security"><h4>Response stays deliberate.</h4><p>Administrator approval binds the exact plan, expires after ten minutes, and is used once. Optional Magnus executes host actions; response controls require its configured bridge.</p><a href="https://github.com/HiveMagnus/Cindertrace/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">Privacy and data handling ${icon("external")}</a></div>`,
  },
  chattermost: {
    captures: [{ label: "Channels", file: "chat", alt: "HiveXUI chat showing a synthetic operations channel between fictional users" }],
    title: "Keep the conversation together.",
    copy: "Channels, direct messages, threads, files and search for people and agents, in a Mattermost-compatible service.",
    points: ["Talk in channels and threads", "Connect an agent gateway", "Use compatible mobile and desktop apps"],
    extra: '<p class="interface-limit">Background mobile push and calls are not implemented. Native Mattermost sessions remain available for the official apps.</p>',
  },
};

// Lucent's modes, from its README: what each one may do on an ordinary task.
export const lucentModes: { name: string; text: string }[] = [
  { name: "off", text: "Bypasses Lucent. Nothing is observed or changed." },
  { name: "observe", text: "Records evidence and sampled self-predictions. Never changes a request." },
  { name: "advise", text: "May also ask the host for one bounded regulation, such as reconsider." },
  { name: "automatic-within-policy", text: "May also apply a strategy that a study promoted, as optional context." },
];
// Studio's areas in HiveXUI.
export const studioAreas: { name: string; text: string }[] = [
  { name: "Team", text: "Assign Ardent agents to the project." },
  { name: "Room", text: "Follow the team's conversation and tasks." },
  { name: "Agents", text: "Open one agent: its profile, its work, its recovery decisions." },
  { name: "Cognitive Lab", text: "Lucent's studies, beliefs and safety review queue." },
];
