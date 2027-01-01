# Hive:Magnus

> The open source stack for agents you run yourself: full-stack agent management on your own infrastructure.

[Visual site](https://hivemagnus.com/) · [Agent index](https://hivemagnus.com/llms.txt) · [Compatibility matrix](https://hivemagnus.com/compatibility.md) · [All guides in one file](https://hivemagnus.com/llms-full.txt)

[Build your first agent](https://hivemagnus.com/#build-agent) uses an editable rule and a local model to write and grade a cited release brief. [Improve an agent](https://hivemagnus.com/#improve-agent) shows how to change the rule and inspect the next run.

## Two deployments: an Ops server and Agent servers

From Hive 4.0.1 a tenant runs two kinds of server, each installed, upgraded and backed up on its own from the same signed release:

| | Ops server | Agent server |
|---|---|---|
| How many | One per tenant | One or more, each joined to the Ops server |
| UI | Hive:Magnus Ops | Hive:Magnus Agents |
| Runs | Oathweave (the tenant's only identity service), Magnus, the Hive Registry; optionally Cindertrace with its collector, Embermend and Ardent Project Studio | Emberpath, HiveMem, HiveSkills; with the full profile also ChatterMost and Emberfold; a Magnus host agent linked to Ops; the agent profiles, such as Ardent with Lucent |
| Never | Runs agents: Magnus refuses agent profiles on the Ops node. Its UI is for operators. | Issues identity. It uses Ops HTTPS for sign-in, signed node traffic, its own Registry record and its host agent's Magnus link. |
| Install | `curl -fsSL https://hivemagnus.com/install-ops.sh \| bash` | `curl -fsSL https://hivemagnus.com/install-agents.sh \| bash` |

Install the Ops server first. In Hive:Magnus Ops, open **Agent servers** to create a one-time join token for each Agent server. The Agent server installer asks for the tenant, the Ops address and its public CA certificate, and reads the token from a file or the prompt, never the command line. It shows its key fingerprint, and an Ops operator approves that fingerprint before any product starts. People sign in with their Ops accounts, and an operator gives each person a role on each Agent server. Both kinds may share one machine, but only separate machines isolate them. See Hive's [Ops](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/OPS.md) and [Agent server](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/AGENT_SERVERS.md) guides.

**Upgrading to Hive {{hm.suite}}?** Follow the [Ops and linked Agent upgrade procedure](https://hivemagnus.com/guides/hive.md#upgrade). New installations use Ops HTTPS for signed control traffic. Move existing listeners and callbacks separately after verification.

**In HiveXUI**, review evidence behind suggested memory corrections, recover enrollment receipts for a selected Agent server in Actors and comment on Word passages in Studio. Chat accepts PDF and DOCX files for download.

Hive 4.0.11 retires Suite 3 conversion. Keep historical backups with their original signed controllers. Use empty directories for a [new tenant](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/FIRST_AGENT.md).

## What it is good for

Hive:Magnus is a set of open source products for running AI agents on infrastructure you own. Each product has one job and its own repository, release and API; Hive installs a tested, signed combination of them and HiveXUI puts them in one browser UI.

- **Run your own assistants.** Create an [Ardent](https://hivemagnus.com/guides/ardent.md) assistant with New Agent in Hive:Magnus Ops; it runs on an Agent server, with its own HiveMem memory identity there. Ardent keeps a durable journal of every task, runs scheduled jobs and can join a ChatterMost channel when you configure one.
- **Manage the hosts your agents live on.** [Magnus](https://hivemagnus.com/guides/magnus.md) inventories Linux hosts and runs jobs, skills, agent rollouts and audit across them. Each host agent enrolls once with a one-time token and keeps its own node key. The web terminal stays off unless you deploy its separate gateway.
- **Put every model behind one endpoint.** [Emberpath](https://hivemagnus.com/guides/emberpath.md) gives agents and tools one OpenAI-compatible API in front of hosted providers, Ollama, llama.cpp or vLLM, with routing, failover before the first token, per-key quotas and a trace for every request. Inference stays external.
- **Give agents memory and reviewed skills.** [HiveMem](https://hivemagnus.com/guides/hivemem.md) keeps long-term memory in workspaces with their own access rules; [HiveSkills](https://hivemagnus.com/guides/hiveskills.md) distributes immutable, digest-verified skill releases; [Emberfold](https://hivemagnus.com/guides/emberfold.md) fits the right context into the next model turn.
- **Investigate and fix with a person in the loop.** [Cindertrace](https://hivemagnus.com/guides/cindertrace.md) correlates signed observations into cases with hashed evidence, and a response approval binds the exact plan, expires after ten minutes and is used once. [Embermend](https://hivemagnus.com/guides/embermend.md) turns findings into recommendations you decide on, then verifies source and runtime outcomes separately; its mutation policies start disabled.
- **Get evidence of how an agent reasons.** [Lucent](https://hivemagnus.com/guides/lucent.md), an optional Ardent extension, runs controlled studies on the agent's own model: forecasts committed before the answers, held-out and regression tests, and a safety screen for any strategy the agent writes for itself. It starts off, and its operator view is the Cognitive Lab in HiveXUI's Studio.
- **Put a team of agents on a project.** [Ardent Project Studio](https://hivemagnus.com/guides/ardent-studio.md) gives several Ardent agents a shared project, a conversation room and deliverable review, in HiveXUI at `/studio`.

[Oathweave](https://hivemagnus.com/guides/oathweave.md) signs people and services in to all of it, with explicit, per-product access. People sign in, and re-authenticate before sensitive actions, on its own page in the browser, with a passkey or a password and MFA; no other product handles a password.

## Two ways to deploy

**Operators and teams: run the whole suite with Hive.**

1. On a fresh Ubuntu or Debian host, run the Ops installer above. Guided setup can install Docker and the other prerequisites with your consent and request a Tailscale certificate. Answer its questions, review the plan and confirm.
2. Open Hive:Magnus Ops at its HTTPS address and sign in with the bootstrap account you named during setup. Add a passkey or an authenticator app, and create an account for each person.
3. On each Agent server host, run the Agent server installer with a join token from **Agent servers** in Hive:Magnus Ops, and choose the `core` or `full` profile. Approve the fingerprint it prints on Ops, then give people a role on that server under **Access**. Accept the Magnus host agent the installer offers, so the server can run agent profiles.
4. Keep each server current on its own schedule: `./hive.sh upgrade` moves to a new signed release, and `./hive.sh backup` and `./hive.sh rehearse` take backups and test restores on a disposable copy.

See the [Hive guide](https://hivemagnus.com/guides/hive.md) for each step.

**Developers: build with the pieces.** Every product runs on its own, so you can use one without the rest:

- `npm i -g @hivemagnus/ardent` installs a headless agent runtime with a management API, A2A, scheduled jobs and plugins ([Ardent guide](https://hivemagnus.com/guides/ardent.md)).
- Point any OpenAI-compatible client at Emberpath's `/v1` API ([Emberpath guide](https://hivemagnus.com/guides/emberpath.md)).
- `@hivemagnus/hivemem-sdk` (TypeScript) and HiveMem's Python SDK talk to its REST memory API ([HiveMem guide](https://hivemagnus.com/guides/hivemem.md)).
- `@hivemagnus/hive-iam-sdk` verifies Oathweave tokens and enforces roles in a Node.js or Hono service; Oathweave speaks OAuth 2.0 and OpenID Connect ([Oathweave guide](https://hivemagnus.com/guides/oathweave.md)).
- `@hivemagnus/emberfold` fits context to a token budget inside your own agent loop ([Emberfold guide](https://hivemagnus.com/guides/emberfold.md)).
- `npx @hivemagnus/magnus@{{hm.version:magnus}} init` installs the standalone Control API ([Magnus guide](https://hivemagnus.com/guides/magnus.md)).
- A reviewed Hive installation file runs `plan` and `install` unattended ([Hive guide](https://hivemagnus.com/guides/hive.md#repeatable-plans)).

Every repository is Apache-2.0 and has an AGENTS.md for people and coding agents who contribute.

## Choose a project

| Need | Project | Guide | Repository |
| --- | --- | --- | --- |
| Install a tested suite from signed, digest-pinned releases, then upgrade, back up and recover it | Hive | [Hive](https://hivemagnus.com/guides/hive.md) | [HiveMagnus/Hive](https://github.com/HiveMagnus/Hive) |
| Reviewed hardening, vulnerability remediation and independent verification through Magnus | Embermend | [Embermend](https://hivemagnus.com/guides/embermend.md) | [HiveMagnus/Embermend](https://github.com/HiveMagnus/Embermend) |
| The browser UI of each server, in an Ops and an Agents edition | HiveXUI | [HiveXUI](https://hivemagnus.com/guides/hivexui.md) | [HiveMagnus/HiveXUI](https://github.com/HiveMagnus/HiveXUI) |
| Identity, sign-in, roles, MFA, service identities and audit | Oathweave | [Oathweave](https://hivemagnus.com/guides/oathweave.md) | [HiveMagnus/Oathweave](https://github.com/HiveMagnus/Oathweave) |
| Route model requests to external providers, with quotas and traces | Emberpath | [Emberpath](https://hivemagnus.com/guides/emberpath.md) | [HiveMagnus/Emberpath](https://github.com/HiveMagnus/Emberpath) |
| Long-term agent memory, sessions, graph and workspaces | HiveMem | [HiveMem](https://hivemagnus.com/guides/hivemem.md) | [HiveMagnus/HiveMem](https://github.com/HiveMagnus/HiveMem) |
| Distribute immutable skills to agents | HiveSkills | [HiveSkills](https://hivemagnus.com/guides/hiveskills.md) | [HiveMagnus/HiveSkills](https://github.com/HiveMagnus/HiveSkills) |
| Inventory and operate Linux hosts, jobs, skills, and agent rollouts | Magnus | [Magnus](https://hivemagnus.com/guides/magnus.md) | [HiveMagnus/Magnus](https://github.com/HiveMagnus/Magnus) |
| Run durable agent tasks, locally or under fleet management | Ardent | [Ardent](https://hivemagnus.com/guides/ardent.md) | [HiveMagnus/Ardent](https://github.com/HiveMagnus/Ardent) |
| Study how an agent selects evidence and test its predictions, as an optional Ardent extension | Lucent | [Lucent](https://hivemagnus.com/guides/lucent.md) | [HiveMagnus/Lucent](https://github.com/HiveMagnus/Lucent) |
| Give a team of Ardent agents a shared project, then review what they deliver | Ardent Project Studio | [Ardent Project Studio](https://hivemagnus.com/guides/ardent-studio.md) | [HiveMagnus/ArdentStudio](https://github.com/HiveMagnus/ArdentStudio) |
| Investigate security observations, preserve evidence, and approve response | Cindertrace | [Cindertrace](https://hivemagnus.com/guides/cindertrace.md) | [HiveMagnus/Cindertrace](https://github.com/HiveMagnus/Cindertrace) |
| Self-host channels, DMs, threads, and agent conversations | ChatterMost | [ChatterMost](https://hivemagnus.com/guides/chattermost.md) | [HiveMagnus/ChatterMost](https://github.com/HiveMagnus/ChatterMost) |
| Fit context and carry continuity into the next model turn | Emberfold | [Emberfold](https://hivemagnus.com/guides/emberfold.md) | [HiveMagnus/Emberfold](https://github.com/HiveMagnus/Emberfold) |

Hive installs only from a signed release. The launcher selects the [latest published suite release](https://github.com/HiveMagnus/Hive/releases/latest) or an exact version you choose, and runs its matching tagged controller. The suite installation guide reviews [Hive {{hm.suite}}](https://github.com/HiveMagnus/Hive/releases/tag/v{{hm.suite}}) and the product versions it pins. When moving from 4.0.20, review the Magnus callback journal and approve the pending migration with `--allow-migrations` on Ops only. From 4.2.2, the console upgrade needs no migration flag or native agent update. Verify Fleet permissions and signed heartbeats before upgrading each linked Agent. The [compatibility matrix](https://hivemagnus.com/compatibility.md#upgrade-paths) lists every boundary, including those inside the Hive 3 line; see also the [Hive guide](https://hivemagnus.com/guides/hive.md#upgrade). A passing disposable rehearsal is not production cutover approval. Existing installations keep their own recovery paths and upgrade guides.

Starting with Hive 3.25.5, we build all Hive suite runtime images on [Chainguard Wolfi](https://www.chainguard.dev/supply-chain-security-101/wolfi-overview). Proser’s application image also uses Wolfi.

Ollama, llama.cpp, other inference services and hosted providers remain external. Hive only configures and verifies endpoints and protected credential references, then registers verified providers with Emberpath. It never installs, manages or stores inference services or model assets.

## How they connect

- In Ops, open [Hermes profile skills](https://hivemagnus.com/guides/hivexui.md#inspect-hermes-skills) to search an inventory or check which skills are disabled. For Ardent, review [task access](https://hivemagnus.com/guides/ardent.md#review-task-access) in Fleet or Studio. On an Agent server, use [restricted inference](https://hivemagnus.com/guides/emberpath.md#restricted-inference) to limit models and providers per key.
- HiveXUI is the single browser UI of a Hive installation: Emberpath, HiveSkills and Cindertrace no longer bundle a web UI of their own. It is a static application with no backend: every call goes to the owning product's API with the signed-in user's own credentials, and sections appear only for installed products. From 0.17.0 it has a dark and a light theme and follows the operating system's preference. Magnus 5 retires its standalone dashboard. Use HiveXUI at `/fleet` for browser access. ChatterMost still serves its native web client for desktop and standalone use. From 0.10.0 HiveXUI also serves a standalone Cindertrace and its investigation lab in local mode, and on a suite installation offers a Cindertrace recovery sign-in when Oathweave is unavailable.
- Hive owns deployment orchestration. The tenant's one Hive Registry runs on the Ops server: it is the install catalog and lookup API, written by `hive.sh` and read through `/api/registry`, and each Agent server sends it only its own record. From Hive 3.13.0 it also serves administrators an inventory of what each host runs beside the signed release pins, which HiveXUI shows on its Installed software page, and from Hive 3.14.0 the service capabilities each product offers the others. It is separate from HiveSkills, the skills registry.
- Oathweave, Emberpath and HiveMem provide independent identity, routing and memory integrations for Magnus. In a Hive installation Magnus's browser pages are HiveXUI's fleet module at `/fleet`. Its web terminal goes through a separate fleet gateway requiring fresh identity verification, and is off unless deployed. Ardent can use HiveMem for long-term memory.
- Cindertrace is a section of HiveXUI in a Hive installation, and also runs standalone with its local login, serving HiveXUI in local mode; 0.8.0 removed its own console. In Hive 4 it is an optional product of the Ops server, with an optional managed `cindertrace-collector` component. Cindertrace's collector can read audit records from Agent servers, but Hive does not set up the managed collector to do so. Oathweave can add identity sign-in and Emberpath can supply scoped routing security metadata; Magnus can add fleet context and explicitly approved host response. Cindertrace owns investigations and evidence; Magnus retains host execution. Its optional [evolving investigation lab](https://hivemagnus.com/guides/cindertrace.md#try-the-evolving-investigation-lab) is a separate disposable synthetic installation that forbids external identity and integrations, so it serves HiveXUI in local mode with its own sign-in and is not reached through a suite installation.
- Ardent is its own product with its own repository. It runs standalone and does not require a Magnus server; Magnus can install and manage it on fleet hosts. In Hive {{hm.suite}} the Magnus host agent stages the Ardent package its signed lock pins ({{hm.version:ardent}}; from 3.2.0 Ardent resumes interrupted tasks and records their lineage), Magnus installs it on an enrolled node, and New Agent in Hive:Magnus Ops creates a profile there. Profiles run on Agent servers or nodes bound to one, never on the Ops node. From Hive 3.15.2, an agent whose model is an Emberpath alias gets an Emberpath client key, created in Emberpath and delivered through Magnus's New Agent.
- Ardent Project Studio is an optional product of the Ops server, the Studio section of Hive:Magnus Ops at `/studio`. It needs Magnus with at least one Ardent agent, HiveMem and Oathweave, and reaches agents only through Magnus.
- Lucent is an optional Ardent extension, not a component of the Hive manifest. Magnus's New Agent offers the reviewed package through **Enable Lucent** and checks its integrity and package-tree digest; it starts in `off` mode. Its operator view is the Cognitive Lab, a Studio area in HiveXUI served by Ardent Project Studio through Magnus's allow-listed Lucent relay. Ardent owns the task journal and the policy pointer, and HiveMem stores private projections of development records.
- Ardent imports a pinned Emberfold library for context fitting. The separate Emberfold HTTP service is optional. Ardent retains its authoritative history and task journal.
- ChatterMost implements Mattermost-compatible REST and WebSocket interfaces. Its browser interface in a Hive installation is a section of HiveXUI; the official apps connect directly. Hermes Agent connects through its Mattermost gateway; Ardent has an optional Mattermost channel.
- Emberfold offers a TypeScript library, CLI, optional authenticated HTTP service, and a standard Hermes context-engine plugin. It has no HiveXUI section and does not require Hive or Magnus.

Enable only the integrations you configure. Installing every project is not a prerequisite for using one.

## Install and explore

The visual homepage leads with the two deployments and their install commands, then tells why the stack exists (eight outcomes, each linking the products it uses), what each installer does, an architecture diagram of the Ops server and its Agent servers, a section for each of the fourteen products grouped by the server it runs on (Hive and HiveXUI on both), the pieces developers can use on their own, and the walkthroughs. For Hive 4, use the two installers above. The generic bootstrap below runs the same checks and, for a Hive 4 release, asks whether to install an Ops server or an Agent server; when `--release` names a 3.x version, it installs that Hive 3 release. The full-stack installer targets Linux today; macOS and Windows are coming. On a fresh Ubuntu or Debian host:

```bash
curl -fsSL https://hivemagnus.com/install.sh | bash
```

[`install.sh`](https://hivemagnus.com/install.sh) is a short bootstrap script served by this site. It clones the newest published release tag of `https://github.com/HiveMagnus/Hive` (or the release you name with `--release X.Y.Z`) into `~/.local/share/hive/releases/X.Y.Z` (or under `HIVE_LAUNCHER_DIR`), where the Hive launcher keeps its releases, and reuses a checkout already there. Before it runs anything from that checkout it verifies it: the Hive publisher key whose SHA-256 the script pins must have signed the release manifest, and the manifest must pin exactly the controller files in the checkout. A release signed by a later key is accepted only through rotation statements that each retired key signed; otherwise the script stops and says to fetch it again. For a Hive 4 release it also verifies the Agent server manifest and confirms that the release is published. It then starts that release's guided setup with your terminal. It needs `curl`, `openssl` and `sha256sum`. If git is missing it asks before installing it with apt; it installs nothing else, and guided setup asks before every change. To read it first, download it with `curl -fsSL https://hivemagnus.com/install.sh -o install.sh` and run `bash install.sh`. The manual install starts from a clone instead:

```bash
git clone https://github.com/HiveMagnus/Hive.git hive && cd hive && ./hive.sh --release latest
```

The launcher resolves `latest` once, reports the exact version, and runs its matching tagged controller. For a Hive 4 release, guided setup first asks for the installation kind, `ops` or `agents`. Replace `latest` with an exact version, such as `{{hm.suite}}`, to choose it explicitly. After setup, use the matching release checkout for lifecycle commands and certificate renewal. If the launcher downloads one, it prints that retained path; otherwise keep using the launcher checkout. Keep the selected directory. Review the plan and confirm to install. On a fresh local host, guided setup offers to install Docker Engine with Compose and Hive's other prerequisite tools with your consent, and Tailscale can supply the DNS name and TLS certificate; otherwise prepare them first. Follow the [Hive guide](https://hivemagnus.com/guides/hive.md#install) for host preparation, TLS and sign-in. Ardent is not a suite container: in Hive {{hm.suite}} the Magnus host agent stages its pinned package and Magnus installs it on the host. Model runtimes and storage stay external.

[Tailscale](https://tailscale.com/download) is the recommended optional path to private access to HiveXUI and a certificate. Install and sign in on your Linux host and browser computer, then enable MagicDNS and HTTPS Certificates using [Tailscale's guide](https://tailscale.com/docs/how-to/set-up-https-certificates). After fetching the Hive launcher and preparing its prerequisites, run `sudo ./scripts/console-certificate.sh tailscale` from the launcher checkout. This helper discovers the host's Tailscale name, requests a certificate and prints the HTTPS origin and file paths to enter in Hive setup. Guided setup can also request it when Tailscale is already signed in with HTTPS Certificates enabled; otherwise the installer asks for existing certificate files. After installation, `sudo ./scripts/console-certificate.sh schedule --config FILE` schedules renewal; replace `FILE` with the protected installation file setup created and rerun from the new checkout after upgrades. Certificates expose the hostname in public Certificate Transparency logs. Your own certificates are supported too. The visual site provides these steps in a keyboard-accessible setup modal.

Each product section pairs an overview with a synthetic capture of its area in HiveXUI, the single browser UI. Magnus and Cindertrace offer multiple views. Ardent has no browser screen; its section explicitly shows Magnus mission control, where its host is managed. Emberfold shows actual synthetic CLI dry-run output. Lucent and Ardent Project Studio have no capture yet; their sections show labelled drawings of Lucent's four modes and Studio's four areas. Each section also says how to use the product without the rest of the suite. The architecture diagram shows the Ops server and its products, the Agent servers and theirs, the agent profiles that run on an Agent server (Ardent with its bundled Emberfold library and the optional Lucent extension), Hive and HiveXUI on both kinds of server, and external inference.

Use `#interface-embermend`, `#interface-hive`, `#interface-magnus`, `#interface-ardent`, `#interface-oathweave`, `#interface-emberpath`, `#interface-hivemem`, `#interface-hiveskills`, `#interface-cindertrace`, `#interface-chattermost`, `#interface-hivexui`, `#interface-emberfold`, `#interface-lucent` or `#interface-ardentstudio` to go directly to a product. The earlier `#security` link still goes to Cindertrace, and `#interfaces` goes to the product overview. The two deployments are at `#deployments`, the use cases at `#uses`, the install at `#install` (each installer at `#install-ops` and `#install-agents`, Hive 3 installations at `#install-3x`), the architecture at `#atlas`, the pieces for developers at `#paths`, and the detailed installation walkthroughs at `#walkthroughs`.

The footer links [GitHub / HiveMagnus](https://github.com/HiveMagnus) and [npm / hivemagnus](https://www.npmjs.com/~hivemagnus). npm includes SDKs and individual packages; the current full suite is installed from a signed Hive release rather than the legacy npm launcher.

## Related projects

Three public projects sit beside the suite and are not installed by Hive:

- [HiveCommon](https://github.com/HiveMagnus/HiveCommon) (`@hivemagnus/hive-common` 0.15.0): the shared server kit the suite products use for Oathweave token verification, the error envelope, health, request context, client addresses and rate limits, service tokens, server-sent event streams, the Hive Registry client, logging and HiveEvents.
- [canvas-word](https://github.com/HiveMagnus/canvas-word): a canvas-based Word document engine for the browser (`@hivemagnus/canvas-word-engine` 2.1.0) and a headless DOCX codec (`@hivemagnus/canvas-word-codec` 1.3.0), maintained MIT forks of canvas-editor projects.
- [Proser](https://github.com/HiveMagnus/proser) (release 1.4.2): a self-hosted writing studio for long-form fiction, installed with its own Docker Compose files. Writers with an Oathweave account sign in through Oathweave in the browser, with passkeys and MFA at Oathweave; 1.2.1 retired its Oathweave password relay, and 1.3.0 serves its audit log as HiveAuditRecord v1 for Cindertrace's collector.

## Limits and licensing

This is a static project documentation site, with no required account or backend. It does not host a public operational API, MCP server, or A2A agent endpoint. The only things it serves besides documentation are the bootstrap scripts above, `/install.sh`, `/install-ops.sh` and `/install-agents.sh`; everything that script installs comes from the Hive repository and its signed releases.

ChatterMost is independently developed and Mattermost-compatible. For background mobile notifications, configure a [push proxy](https://hivemagnus.com/guides/chattermost.md) with `PUSH_NOTIFICATION_SERVER`. Native Mattermost sessions remain available. Calls and the upstream plugin marketplace are unsupported. Mattermost, Inc. does not affiliate with, endorse, or sponsor ChatterMost.

Lucent 0.6.0 starts off on every agent. Its acceptance ledger distinguishes live runs from fixture tests. The Linux Codex Memory preview is a separate opt-in.

Embermend is optional in compatible signed Hive releases and requires Magnus. Begin with explicitly scoped assessment; production mutation policies remain disabled until authorized. Its acceptance ledger records bounded reference workflows, failure recovery and coverage limits.

The ecosystem products, HiveCommon and Proser use Apache-2.0; canvas-word's forks use MIT. Read the relevant repository's AGENTS.md before contributing. See the [site source](https://github.com/HiveMagnus/HiveMagnus) for the website itself.

Read the [upgrade-brief workflow study](/workflow-study.md) for the seeded correction, four matched comparisons and their time, token and defect counts.

For a model connection failure, verify the endpoint’s `/v1/models` response, the exact model ID, any required endpoint key, and support for tool calls. Keep setup time separate from the first successful task.

The released starter source is [Ardent 3.9.0](https://github.com/HiveMagnus/Ardent/tree/a8767c6d5a5ec0dd5bdd6e34921059039452159c/client/examples/upgrade-brief). To make a visible second revision, request two-space JSON indentation while keeping the same six fields, then compare the artifact digests and grades.
