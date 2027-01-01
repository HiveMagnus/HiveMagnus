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
    job: "Installs an Ops server or an Agent server from a signed release",
    detail:
      "Hive is the Bash installer and controller. From Hive 4, each release carries two signed manifests under one version: one for the Ops server and one for Agent servers. <code>hive.sh</code> installs either kind from its digest-pinned manifest, joins an Agent server to its Ops server, and upgrades, backs up and rehearses restores for each kind on its own schedule. The tenant's one Hive Registry runs on the Ops server and keeps a record for every installation; it is separate from the HiveSkills registry.",
    href: "https://github.com/HiveMagnus/Hive",
    guide: "/guides/hive.md",
    connections: [
      { to: "Ops server", how: "Oathweave, Magnus and the Hive Registry; Cindertrace, Embermend and Ardent Project Studio are optional" },
      { to: "Agent servers", how: "Emberpath, HiveMem and HiveSkills; the full profile adds ChatterMost and Emberfold" },
      { to: "HiveXUI", how: "the Ops or Agents edition, behind each installation's own HTTPS ingress" },
      { to: "Hive Registry", how: "one per tenant, on the Ops server; each Agent server writes only its own record" },
      { to: "Joining", how: "a one-time join token from Ops, then an operator approves the Agent server's key fingerprint" },
      { to: "External inference", how: "verified endpoints and protected references; no model or runtime provisioning" },
    ],
    alone: { label: "Install", code: "curl -fsSL https://hivemagnus.com/install-ops.sh | bash\ncurl -fsSL https://hivemagnus.com/install-agents.sh | bash", text: "The Ops server first, then each Agent server. Needs only Bash, jq, OpenSSL and Docker Compose on the controller; guided setup offers to install them." },
  },
  hivexui: {
    name: "HiveXUI",
    role: "Browser UI · one sign-in",
    job: "The browser UI, in an Ops edition and an Agents edition",
    detail: "The single browser UI of a Hive installation, built from one code base in two editions. Hive:Magnus Ops covers the fleet, identity, security, Embermend, Studio and the list of Agent servers; Hive:Magnus Agents covers one Agent server's models, memory, skills and chat. In Ops, open a Hermes profile to search its installed skills and see which are enabled. Each console shows only installed products. It is a static TypeScript and React application with a dark and a light theme and no backend of its own. Every call goes to the owning product's API with your own credentials.",
    href: "https://github.com/HiveMagnus/HiveXUI",
    guide: "/guides/hivexui.md",
    connections: [
      { to: "Oathweave", how: "one sign-in, on the Ops server, for both editions" },
      { to: "Product APIs", how: "each installation's own HTTPS ingress; no database access or signing keys" },
      { to: "Magnus", how: "the fleet pages, as the module at /fleet" },
      { to: "Ardent Project Studio", how: "the Studio section, a fullscreen page at /studio, with the Cognitive Lab for Lucent" },
    ],
    alone: { label: "In the suite", text: "Hive serves the Ops edition on the Ops server and the Agents edition on each Agent server. Its local mode serves a single product, such as Cindertrace on its own." },
  },
  oathweave: {
    name: "Oathweave",
    role: "Identity · access · enrollment",
    job: "One sign-in, and explicit access to each product",
    detail: "Identity and access management: OAuth 2.0 and OpenID Connect, role-based access, MFA and passkeys, service identities and an append-only audit trail. It is the tenant's only identity service and runs on the Ops server; Agent servers trust it and cannot issue identity. People sign in on the Ops address, and an operator gives each person a role on each Agent server. Each receiving API validates its own audience and permissions; identities are never merged by email.",
    href: "https://github.com/HiveMagnus/Oathweave",
    guide: "/guides/oathweave.md",
    connections: [
      { to: "HiveXUI", how: "public clients with Authorization Code and PKCE; browser tokens stay in memory" },
      { to: "Product APIs", how: "independent resource authorization and explicit account links" },
      { to: "Magnus", how: "identity mappings; approved host changes remain Magnus jobs" },
      { to: "Agent servers", how: "join and link endpoints, and scoped identities for each server's products" },
    ],
    alone: { label: "In your service", code: "npm i @hivemagnus/hive-iam-sdk", text: "Verify Oathweave tokens and enforce roles in a Node.js or Hono service." },
  },
  emberpath: {
    name: "Emberpath",
    role: "Models · routing · telemetry",
    job: "One OpenAI-compatible endpoint in front of your models",
    detail: "An OpenAI-compatible model gateway with a separate administration API. Clients talk to one endpoint; Emberpath picks an upstream provider, fails over when it is safe to, enforces per-key quotas and records a trace for every request. A request can also ask for optional cognitive signals, such as token log probabilities and sample agreement, each with its provenance. Administrators can restrict each inference key to selected models, providers and local function tools. They sign in through Oathweave in the browser. It runs on each Agent server. Inference services stay external: it routes to them and never installs or manages them.",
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
    detail: "Long-term memory for agents, backed by Qdrant: storage and retrieval, sessions, a knowledge graph, consolidation, webhooks and per-account workspace access. Native SDKs and the Hermes memory provider share one REST API. It runs on each Agent server, and its credentials and backups stay independent of model routing.",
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
    detail: "The skills registry for agents: a digest-verified archive API with immutable releases, channels, assignments and audited distribution. It runs on each Agent server and is unrelated to the Hive Registry. Approved host deployment runs through Magnus jobs and agents.",
    href: "https://github.com/HiveMagnus/HiveSkills",
    guide: "/guides/hiveskills.md",
    connections: [
      { to: "HiveXUI", how: "catalogue, archive and assignment administration" },
      { to: "Magnus", how: "approved host deployment execution" },
      { to: "Agents", how: "authenticated manifests and immutable archive distribution" },
    ],
    alone: { label: "In the suite", text: "On every Agent server, as a digest-pinned image with its screens in Hive:Magnus Agents." },
  },
  emberfold: {
    name: "Emberfold",
    role: "Context · continuity",
    job: "Fits the right context into the next model turn",
    detail: "A portable context engine with a TypeScript library, CLI, HTTP service and Hermes plugin. Its HTTP service runs on Agent servers with the full profile; it has no HiveXUI section. Ardent uses its library for context fitting while retaining its own authoritative history, and it reports which sources reached the model.",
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
    detail: `A headless agent runtime with durable tasks, typed tools, scheduled jobs and a task journal. Run it on its own or let Magnus manage it. In Hive 4 its profiles run on Agent servers, beside the products they use, and on other nodes bound to an Agent server; the Ops server refuses them. Operators can grant tools and network access by task context. Ardent uses a pinned Emberfold library for context fitting, can connect to HiveMem and ChatterMost, and takes plugins such as Lucent. Hive ${HIVE_SUITE_VERSION} ships no Ardent container: the Magnus host agent stages the pinned package, Magnus installs it, and you create a profile with New Agent in Hive:Magnus Ops.`,
    href: "https://github.com/HiveMagnus/Ardent",
    guide: "/guides/ardent.md",
    connections: [
      { to: "Magnus", how: "optional installation and management, from Hive:Magnus Ops" },
      { to: "Agent server", how: "where its profiles run, using that server's models, memory and chat" },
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
    alone: { label: "On an Ardent profile", code: "plugins:\n  - '@hivemagnus/lucent'", text: "Needs Ardent 3.10.3 or later in the 3.x line. In the suite, select Enable Lucent in New Agent instead." },
  },
  ardentstudio: {
    name: "Ardent Project Studio",
    role: "Team projects · rooms · review",
    job: "Puts a team of agents on one project, with review",
    detail: "Team projects for Ardent agents: team assignment, the conversation room and deliverable review, as the Studio section of HiveXUI. Its Cognitive Lab area is the operator's view of Lucent. It is optional and runs on the Ops server, because it holds a Magnus credential. It needs Magnus with an Ardent agent, HiveMem on an Agent server and Oathweave, and Magnus stays the only path from a project to its agents.",
    href: "https://github.com/HiveMagnus/ArdentStudio",
    guide: "/guides/ardent-studio.md",
    connections: [
      { to: "HiveXUI", how: "the Studio section, a fullscreen page at /studio" },
      { to: "Magnus", how: "the only path from team projects to Ardent agents" },
      { to: "HiveMem", how: "a workspace for each project" },
      { to: "Lucent", how: "the Cognitive Lab area, through Magnus's allow-listed relay" },
      { to: "Oathweave", how: "sign-in and scoped project, template and review permissions" },
    ],
    alone: { label: "On the Ops server", text: "An optional product of the Ops server. Guided setup installs the Ops server without it." },
  },
  magnus: {
    name: "Magnus",
    role: "Fleet · operations · hosts",
    job: "Sees and operates the hosts where your agents live",
    detail:
      "Fleet inventory, jobs, skills, rollouts and audit for Linux hosts. It runs on the Ops server, and its browser pages are the fleet section of Hive:Magnus Ops, signed in through Oathweave. Each Agent server runs a Magnus host agent linked to it, and Magnus refuses agent profiles on the Ops node itself. It can install and manage Ardent, a separate agent runtime, on fleet hosts, and offers the reviewed Lucent extension when you create an agent. The web terminal is a separate gateway requiring step-up, off unless you deploy it.",
    href: "https://github.com/HiveMagnus/Magnus",
    guide: "/guides/magnus.md",
    connections: [
      { to: "Ardent", how: "installs the pinned runtime package and manages its profiles on Agent servers" },
      { to: "Agent servers", how: "each one's host agent links to Magnus with a token bound to that server" },
      { to: "Lucent", how: "installs the reviewed extension, and relays the Cognitive Lab's allow-listed routes" },
      { to: "HiveXUI", how: "the fleet pages, through an allowlist of browser routes" },
      { to: "Ardent Project Studio", how: "the only path from team projects to Ardent agents" },
      { to: "Fleet gateway", how: "holds the restricted SSH key for the optional web terminal" },
      { to: "Oathweave / Emberpath / HiveMem", how: "optional sign-in, model routing and shared memory" },
      { to: "Cindertrace", how: "optional observations, fleet context, and approved host response" },
      { to: "Embermend", how: "required execution boundary for independently authorized remediation" },
    ],
    alone: { label: "On its own", code: `npx @hivemagnus/magnus@${pin("magnus")} init`, text: "Magnus 5 installs the Control API. For browser access, use HiveXUI at /fleet." },
  },
  embermend: {
    name: "Embermend",
    role: "Hardening · remediation · verification",
    job: "Turns security findings into reviewed, verified changes",
    detail: "Continuous hardening and vulnerability remediation for Magnus-managed hosts and applications. Embermend records findings, evidence, recommendations, decisions and verification; Magnus owns enrollment, bounded execution and receipts. Source fixes, published images, deployed fixes and operational health stay separate. In Hive 4 it is an optional product of the Ops server, beside Magnus. Production automation starts disabled.",
    href: "https://github.com/HiveMagnus/Embermend",
    guide: "/guides/embermend.md",
    connections: [
      { to: "Magnus", how: "required capability admission, isolated workers, execution ownership and receipts" },
      { to: "HiveXUI / Oathweave", how: "recommendations and decisions using scoped product access" },
      { to: "Ardent", how: "typed investigation and planning tools; no self-approval" },
      { to: "External inference", how: "approved Codex or Claude local CLI, llama.cpp, or OpenAI-compatible model endpoint" },
      { to: "Cindertrace / ChatterMost / HiveMem / HiveSkills", how: "optional context and notifications" },
    ],
    alone: { label: "On the Ops server", text: "An optional product of the Ops server, which requires its Magnus. Guided setup installs the Ops server without it." },
  },
  cindertrace: {
    name: "Cindertrace",
    role: "Security · cases · evidence",
    job: "Turns security observations into an investigation",
    detail:
      "Correlated cases, hashed evidence, investigations, policies and audit. In Hive 4 it is an optional product of the Ops server and a section of Hive:Magnus Ops; its collector can read audit records from Agent servers, though Hive does not set up its managed collector to do so. It also runs on its own with its local administrator sign-in, served through HiveXUI in local mode, then optionally connects Magnus fleet context and approved response. A separate disposable lab lets people and agents revise an investigation as evidence arrives.",
    href: "https://github.com/HiveMagnus/Cindertrace",
    guide: "/guides/cindertrace.md",
    connections: [
      { to: "HiveXUI", how: "the suite's security section, using resource tokens" },
      { to: "Oathweave / Emberpath", how: "optional sign-in and scoped identity and routing security metadata" },
      { to: "Magnus", how: "optional fleet context and execution of explicitly approved host responses" },
      { to: "Agent servers", how: "the collector can pull their audit records" },
      { to: "Configured sources", how: "signed observations from endpoint, network, identity, and application adapters" },
    ],
    alone: { label: "On its own", code: "npm run init && docker compose up --build -d", text: "From a clone at a release tag: its API, datastores and HiveXUI in local mode, with a local administrator." },
  },
  chattermost: {
    name: "ChatterMost",
    role: "Conversation · channels",
    job: "A self-hosted place for people and agents to talk",
    detail:
      "A Mattermost-compatible chat backend for channels, direct messages, threads, and agent conversations. In Hive 4 it runs on Agent servers with the full profile, and its browser interface is a section of Hive:Magnus Agents. The official Mattermost mobile and desktop apps connect directly, and the product keeps a small web UI that the desktop app loads and recovery relies on. Configure a push proxy for background mobile notifications. Calls are unsupported.",
    href: "https://github.com/HiveMagnus/ChatterMost",
    guide: "/guides/chattermost.md",
    connections: [
      { to: "HiveXUI", how: "sign-in through Ops, exchanged for a short native chat session" },
      { to: "Hermes Agent", how: "documented setup through its Mattermost gateway" },
      { to: "Ardent", how: "optional Mattermost channel, configured in the Ardent profile" },
    ],
    alone: { label: "On its own", text: "A versioned Compose bundle with a manager for setup, start and upgrades. Verify the archive, then run setup." },
  },
};

export function isProjectId(value: string | undefined): value is ProjectId {
  return value !== undefined && Object.hasOwn(projects, value);
}

// The products, by where Hive 4 installs them: two on both kinds of server, then each kind's own.
export type Layer = { id: string; title: string; lede: string; products: [ProjectId, ...ProjectId[]] };
export const sharedLayer: Layer = { id: "both", title: "On both servers", lede: "Hive installs and upgrades each server, and HiveXUI is its browser UI, in one edition for each kind.", products: ["hive", "hivexui"] };
export const layers: [Layer, ...Layer[]] = [
  { id: "ops", title: "The Ops server", lede: "One per tenant. Identity, the fleet, security and team projects. Its console is for operators, and it never runs agents.", products: ["oathweave", "magnus", "cindertrace", "embermend", "ardentstudio"] },
  { id: "agents", title: "The Agent servers", lede: "As many as you need, each joined to the Ops server. Models, memory, skills, context and chat, and the agents that use them.", products: ["emberpath", "hivemem", "hiveskills", "emberfold", "chattermost", "ardent", "lucent"] },
];
export const projectOrder: ProjectId[] = [sharedLayer, ...layers].flatMap(layer => layer.products);

// What the stack is for, told as outcomes. Each product link jumps to its section.
export type UseCase = { icon: string; title: string; story: string; uses: ProjectId[] };
export const useCases: UseCase[] = [
  { icon: "ardent", title: "Assistants that keep going", story: "Ardent journals every task, runs scheduled jobs and resumes after a restart. Create an assistant from Hive:Magnus Ops; it runs on an Agent server, with its own memory there.", uses: ["ardent", "magnus", "hivemem", "chattermost"] },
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
  { icon: "pieces", title: "Split by design", text: "Agent-facing services run on Agent servers, apart from identity and fleet control on the Ops server." },
  { icon: "person", title: "People decide", text: "Approvals bind an exact plan, and automation that changes things starts off." },
];

// The two deployments: what each server is for, and the command that installs it.
export type DeploymentId = "ops" | "agents";
export type InstallWay = { id: string; label: string; code: string; note: string };
export type Deployment = {
  id: DeploymentId;
  name: string;
  ui: string;
  count: string;
  summary: string;
  runs: string[];
  never: string;
  scriptUrl: string;
  command: string;
  ways: [InstallWay, ...InstallWay[]];
  steps: { title: string; text: string }[];
};
const way = (kind: DeploymentId, url: string, command: string): [InstallWay, ...InstallWay[]] => [
  { id: `${kind}-one-line`, label: "One line", code: command, note: "Fetches the newest signed Hive 4 release, verifies both of its manifests and opens guided setup. It asks before it installs anything." },
  { id: `${kind}-inspect`, label: "Read it first", code: `curl -fsSL ${url} -o install-${kind}.sh\nless install-${kind}.sh\nbash install-${kind}.sh`, note: "A few hundred lines of Bash. Read it, then run the copy you read." },
  { id: `${kind}-clone`, label: "From a clone", code: `git clone https://github.com/HiveMagnus/Hive.git hive && cd hive && ./hive.sh install --kind ${kind} --release latest`, note: "The manual install. The script starts from a release tag instead and checks its signature against the publisher key it pins before it runs anything. Replace <code>latest</code> with an exact version to choose it." },
];
const opsUrl = "https://hivemagnus.com/install-ops.sh";
const agentsUrl = "https://hivemagnus.com/install-agents.sh";
export const deployments: [Deployment, Deployment] = [
  {
    id: "ops",
    name: "Ops server",
    ui: "Hive:Magnus Ops",
    count: "One per tenant",
    summary: "Where you sign in and run the fleet. Install it first.",
    runs: ["Oathweave, the tenant's only sign-in", "Magnus, for the fleet and agent profiles", "The Hive Registry of every server", "Optional: Cindertrace, Embermend, Ardent Project Studio"],
    never: "Never runs agents. Its console is for operators.",
    scriptUrl: opsUrl,
    command: `curl -fsSL ${opsUrl} | bash`,
    ways: way("ops", opsUrl, `curl -fsSL ${opsUrl} | bash`),
    steps: [
      { title: "Verifies the release", text: "Clones the newest Hive 4 release tag into <code>~/.local/share/hive/releases</code> and runs nothing from it until the publisher key the script pins has signed both of its manifests and they pin exactly its controller." },
      { title: "Prepares the host, with consent", text: "Lists what the host still needs, such as Docker Engine and Compose, and applies it with sudo only when you agree." },
      { title: "Shows a plan, then installs", text: "Asks for the Ops address, its certificate and the public CA that validates it, and the networks operators, Agent servers and nodes connect from. Review the plan and confirm; nothing is installed before that." },
      { title: "Issues join tokens", text: "Open <strong>Agent servers</strong> in Hive:Magnus Ops to create a one-time join token for each Agent server, and pass it on through a protected channel." },
    ],
  },
  {
    id: "agents",
    name: "Agent server",
    ui: "Hive:Magnus Agents",
    count: "One or more",
    summary: "Where your agents run, and the services they call. Join each one to the Ops server.",
    runs: ["Emberpath, HiveMem and HiveSkills", "ChatterMost and Emberfold with the full profile", "A Magnus host agent linked to Ops", "Your agent profiles, such as Ardent with Lucent"],
    never: "Never issues identity. Calls Ops for sign-in, its own Registry record and its host agent's link only.",
    scriptUrl: agentsUrl,
    command: `curl -fsSL ${agentsUrl} | bash`,
    ways: way("agents", agentsUrl, `curl -fsSL ${agentsUrl} | bash`),
    steps: [
      { title: "Verifies the release", text: "The same checks as the Ops installer, for the same Hive 4 release, then guided setup for an Agent server." },
      { title: "Asks for the Ops link", text: "The tenant, the Ops address and its public CA certificate, and the one-time join token, read from a file or typed at the prompt. The token never goes on the command line." },
      { title: "Waits for approval", text: "Shows this server's key fingerprint. An Ops operator compares it and approves the server before any product starts." },
      { title: "Starts the products", text: "Then offers the Magnus host agent, enrolled with a token Ops binds to this server, so the server can run agent profiles." },
    ],
  },
];
export const afterInstall: { title: string; text: string; code?: string }[] = [
  { title: "Sign in on Ops", text: "Open Hive:Magnus Ops at its HTTPS address and sign in with the bootstrap account you named during setup. Add a passkey or an authenticator app, then create an account for each person. Each Agent server's UI sends you to Ops to sign in, with the same account." },
  { title: "Give people a role", text: "In <strong>Access</strong> on Hive:Magnus Ops, give each person the role they should have on each Agent server. Access is granted server by server." },
  { title: "Keep each server current", text: "Moving from Hive 4.0 to 4.1? Review the <a href='/guides/hive.md#upgrade'>Magnus callback journal migration</a> on Ops first. Verify signed heartbeats before upgrading each Agent server. Use <code>--ops-config</code> for native agents installed by Hive." },
];
export const coming3x = {
  title: "Already running Hive 3?",
  text: "Hive 4.0.11 retires Suite 3 migration. Keep your original signed controller and backups for recovery. To start a new tenant, use separate hosts and empty installation directories.",
  href: `https://github.com/HiveMagnus/Hive/blob/v${HIVE_SUITE_VERSION}/deployment/SPLIT_MIGRATION.md`,
};

export type DevPiece = { code: string; title: string; text: string; href: string; label: string };
export const developerPieces: DevPiece[] = [
  { title: "An agent runtime", code: "npm i -g @hivemagnus/ardent", text: "Headless, with a management API, A2A, scheduled jobs and plugins.", href: "/guides/ardent.md", label: "Ardent guide" },
  { title: "A model gateway", code: "https://localhost:4020/v1", text: "Point any OpenAI-compatible client at Emberpath and let it route, fail over and trace.", href: "/guides/emberpath.md", label: "Emberpath guide" },
  { title: "Agent memory", code: "npm i @hivemagnus/hivemem-sdk", text: "TypeScript client for HiveMem's REST memory API; a Python SDK is in its repository.", href: "/guides/hivemem.md", label: "HiveMem guide" },
  { title: "Token verification", code: "npm i @hivemagnus/hive-iam-sdk", text: "Verify Oathweave tokens and enforce roles in a Node.js or Hono service. Oathweave speaks OAuth 2.0 and OpenID Connect.", href: "/guides/oathweave.md", label: "Oathweave guide" },
  { title: "Context fitting", code: "npm i @hivemagnus/emberfold", text: "Fit context to a token budget inside your own agent loop, with protected spans kept intact.", href: "/guides/emberfold.md", label: "Emberfold guide" },
  { title: "A fleet manager", code: `npx @hivemagnus/magnus@${pin("magnus")} init`, text: "Run the Magnus Control API on one host. Add HiveXUI for browser access.", href: "/guides/magnus.md", label: "Magnus guide" },
  { title: "A shared server kit", code: "npm i @hivemagnus/hive-common", text: "What the suite's services share: Oathweave token verification, the error envelope, health, request context, the Hive Registry client, logging and events.", href: "https://github.com/HiveMagnus/HiveCommon#readme", label: "HiveCommon README" },
  { title: "A DOCX codec", code: "npm i @hivemagnus/canvas-word-codec", text: "Convert DOCX to a validated Word exchange document and back, headless; its sibling engine renders and edits it on a canvas (MIT forks of canvas-editor).", href: "https://github.com/HiveMagnus/canvas-word#readme", label: "canvas-word README" },
];

// Real HiveXUI captures with synthetic data, from the edition of the server the screen is on, and drawn
// figures for the products without one. `edition` is Ops unless it says Agents.
export type Capture = { label: string; file: string; alt: string; edition?: "Ops" | "Agents" };
export type Area = { title: string; copy: string; points: string[]; captures: Capture[]; extra?: string };
const fleetCaptures: [Capture, Capture, Capture] = [
  { label: "Overview", file: "fleet-overview", alt: "HiveXUI Ops fleet overview with a radar of fourteen synthetic nodes, gauges and recent commands" },
  { label: "Fleet map", file: "fleet-map", alt: "HiveXUI Ops fleet map showing fourteen synthetic nodes grouped by documentation subnet" },
  { label: "Mission control", file: "fleet-mission", alt: "HiveXUI Ops mission control showing fleet posture, dependency health and synthetic fleet figures" },
];
export const areas: Record<ProjectId, Area> = {
  hive: {
    captures: [{ label: "Installation", file: "hive-overview", alt: "HiveXUI Ops server overview listing two joined synthetic Agent servers and its products passing their readiness checks" }],
    title: "Two installers in. Signed releases after.",
    copy: "A Bash controller with no Node or Python runtime of its own. It installs the Ops server or an Agent server from that kind's signed manifest, joins Agent servers to their Ops server, then plans, upgrades, backs up and rehearses restores for each one.",
    points: ["One release version, one signed manifest for each kind", "Join, suspend, revoke or leave an Agent server", "Backups, restore rehearsals and rollback for each server"],
    extra: '<p class="interface-limit">The image is Hive\'s section of HiveXUI on the Ops server, which lists the joined Agent servers and checks that each of its products answers. The Hive Registry has no screen there. Use <code>hive.sh registry</code>, or the read-only lookups at <code>/api/registry</code>.</p>',
  },
  hivexui: {
    captures: [{ label: "Command palette", file: "palette", alt: "HiveXUI Ops command palette listing screens across the Ops server's products" }],
    title: "One shell. Your own credentials.",
    copy: "Press Ctrl or Cmd + K to reach any screen you can use. Sections appear only for installed products, in a dark or a light theme that follows your system.",
    points: ["No backend, database access or signing keys", "Access tokens stay in memory", "Each call goes to the owning product's API"],
    extra: '<p class="interface-limit">HiveXUI\'s README tracks the workflows still under acceptance. Synthetic screenshots do not establish backend authorization or workflow parity.</p>',
  },
  oathweave: {
    captures: [{ label: "Users", file: "identity", alt: "HiveXUI Ops identity directory listing synthetic example.com users with roles and status" }],
    title: "One sign-in. Explicit links.",
    copy: "Users, roles, clients, service accounts, sessions and audit, alongside the identity that signs you in to everything else.",
    points: ["Use PKCE and resource audiences", "Recover enrollment receipts for a selected Agent server", "Link accounts by issuer and subject, never by email"],
  },
  emberpath: {
    captures: [{ label: "Traces", file: "models", edition: "Agents", alt: "HiveXUI Agents request traces showing synthetic model requests, providers, outcomes and status codes" }],
    title: "Routing has one owner.",
    copy: "Providers, routing rules, tests, client keys and a trace for every request. The inference services themselves stay external.",
    points: ["Manage providers and aliases", "Apply quotas and inspect traces", "Keep model and memory endpoints distinct"],
  },
  hivemem: {
    captures: [{ label: "Memories", file: "memories", edition: "Agents", alt: "HiveXUI Agents memory page showing synthetic memory records, sessions and agents" }],
    title: "Memory stays with its workspace.",
    copy: "Review a suggested correction alongside its evidence. Your decision leaves the source memory intact. Provider comparisons and image descriptions need permission and consent.",
    points: ["Grant private projects individually", "Inspect consolidation and queued work", "Retain independent storage and backups"],
  },
  hiveskills: {
    captures: [{ label: "Skills", file: "skills", edition: "Agents", alt: "HiveXUI Agents skills catalogue listing synthetic skills with their descriptions" }],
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
    extra: '<p>Lucent 0.6 supports controlled studies and opt-in saved choices. Its <a href="https://github.com/HiveMagnus/Lucent/blob/v0.6.0/ACCEPTANCE.md">acceptance ledger</a> separates what has run live from what has fixture coverage only, and much of the monitoring of ordinary tasks is in the second group. The figure is a drawing of the four modes, not a screen capture.</p>',
  },
  ardentstudio: {
    captures: [],
    title: "A project room for your agents.",
    copy: "Assign a team of Ardent agents to a project, follow their conversation in the room and review what they deliver before it ships. In Word deliverables, select a paragraph or table passage to leave a comment.",
    points: ["Agents are reached only through Magnus", "A HiveMem workspace for each project", "The Cognitive Lab sits beside Team, Room and Agents"],
    extra: "<p>Studio needs Magnus with at least one Ardent agent, HiveMem and Oathweave. The figure is a drawing of its four areas, not a screen capture.</p>",
  },
  magnus: {
    captures: fleetCaptures,
    title: "Know your fleet.",
    copy: "Open /fleet in HiveXUI to check node health, run jobs and manage rollouts. Search installed skills by Hermes profile or review an Ardent agent’s access before assigning work. Hive nodes use their server’s HTTPS address. Independent hosts keep their own management port.",
    points: ["Check runtime versions and advisories", "Operate jobs and managed agents", "Preview and verify callback changes"],
    extra: `<div class="response-note"><h4>The web terminal stays off.</h4><p>It runs through a separate fleet gateway that holds the SSH key, so neither the browser nor the Magnus API does. Until you deploy it, HiveXUI offers no terminal. Opening one needs an ADMIN link, the terminal permission, identity verified in the last five minutes and an approved host key.</p><a href="https://github.com/HiveMagnus/Magnus/tree/main/services/fleet-gateway" target="_blank" rel="noopener noreferrer">Fleet gateway security model ${icon("external")}</a></div>`,
  },
  embermend: {
    captures: [{ label: "Recommendations", file: "embermend-recommendations", alt: "HiveXUI Ops Embermend showing a synthetic recommendation awaiting a decision, distinct source and runtime outcomes, and supporting evidence" }],
    title: "Explain. Decide. Verify.",
    copy: "Review a proposed change and its impact, then follow authorized work to independently verified outcomes. Evidence and historical uncertainty remain available when work pauses or needs recovery.",
    points: ["Review the exact revision before dispatch", "Keep source, deployment and health evidence distinct", "Preserve unknown outcomes without replaying changes"],
    extra: '<p class="interface-limit">The image is a synthetic documentation example. Production rollout begins with scoped assessment; mutation policies remain disabled until explicitly granted. Supported reference journeys and remaining coverage are documented in <a href="https://github.com/HiveMagnus/Embermend/blob/main/docs/ACCEPTANCE.md">the acceptance ledger</a>.</p>',
  },
  cindertrace: {
    captures: [
      { label: "Overview", file: "cindertrace-overview", alt: "HiveXUI Ops security overview showing synthetic open cases, confidence and source posture" },
      { label: "Investigation", file: "cindertrace-case", alt: "HiveXUI Ops synthetic case showing the evidence braid, affected entities, and recommended investigation" },
    ],
    title: "Follow the evidence.",
    copy: "Connect security observations to a case, preserve evidence, and revise hypotheses, signed in through Oathweave like every other section.",
    points: ["Correlate signed observations", "Compare revisions as evidence arrives", "Keep containment under human approval"],
    extra: `<div class="response-note"><h4>The lab runs apart from the suite.</h4><p>The investigation lab is a separate disposable installation with synthetic evidence. It forbids external identity and integrations, so it serves HiveXUI in local mode with its own local login and is not reached through a suite installation. Containment there is a human-approved simulation.</p><a href="/guides/cindertrace.md#try-the-evolving-investigation-lab">Try the disposable investigation lab ${icon("arrow")}</a></div><div class="response-note" id="security"><h4>Response stays deliberate.</h4><p>Administrator approval binds the exact plan, expires after ten minutes, and is used once. Optional Magnus executes host actions; response controls require its configured bridge.</p><a href="https://github.com/HiveMagnus/Cindertrace/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">Privacy and data handling ${icon("external")}</a></div>`,
  },
  chattermost: {
    captures: [{ label: "Channels", file: "chat", edition: "Agents", alt: "HiveXUI Agents chat showing a synthetic channel between fictional users" }],
    title: "Keep the conversation together.",
    copy: "Channels, direct messages, threads, files and search for people and agents, in a Mattermost-compatible service.",
    points: ["Share PDF and DOCX files up to 10 MiB each", "Connect an agent gateway", "Use compatible mobile and desktop apps"],
    extra: '<p class="interface-limit">Mobile notifications require a push proxy when the app is in the background. Calls are unsupported.</p>',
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
