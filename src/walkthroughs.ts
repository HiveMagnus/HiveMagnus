import { HIVE_RELEASE_URL, HIVE_SUITE_VERSION, pin } from "./release";

// Interactive walkthroughs: browser-only explanations of documented commands. Recheck each against
// its owning repository when a release changes (docs/agent-guides.md).
export type DemoId = "hive" | "magnus" | "ardent" | "lucent" | "embermend" | "cindertrace" | "chattermost";
export type Step = { title: string; text: string; code?: string; note?: string; kind?: "address" };
export type Demo = {
  label: string;
  kicker: string;
  title: string;
  intro: string;
  requires: string[];
  steps: [Step, ...Step[]];
  guide: string;
  guideLabel: string;
};

export const demos: Record<DemoId, Demo> = {
  lucent: {
    label: "Lucent",
    kicker: "Agent cognition",
    title: "Run a first study",
    intro:
      "Lucent is an optional Ardent extension, offered when you create an agent. It starts off and does nothing until you choose a mode. A study runs as an ordinary Ardent task on the agent's own model and keeps its evidence in the profile's journal.",
    requires: [
      `Hive ${HIVE_SUITE_VERSION} with Magnus and Ardent Project Studio, and on the agent's node a Magnus host agent that reports Studio level 7 (this release pins ${pin("magnus-agent")})`,
      "Ardent 3.8.0 or later; this release stages " + pin("ardent"),
      "A llama.cpp-compatible model endpoint for the agent",
    ],
    steps: [
      {
        title: "Create an agent with Lucent",
        text: "In HiveXUI, open New Agent from the Magnus section or from Studio. Choose a node that reports the reviewed Lucent package and select Enable Lucent on the Model step. The Review step shows the version it will install.",
        note: "Magnus checks the package's version, npm archive integrity and package-tree digest before and during the install. On a node that reports no reviewed package, the option stays disabled.",
      },
      {
        title: "Choose a mode",
        text: "Open the agent's Cognitive Lab in Studio and use Change mode, which needs a Magnus administrator, or use the agent's own Ardent CLI with its profile-local credential. Observe records evidence and never changes a request.",
        code: "ardent --profile lab lucent status\nardent --profile lab lucent mode observe",
        note: "The modes are off, observe, advise and automatic-within-policy. Replace <code>lab</code> with your profile's name. Switching to off stops a running study and keeps its partial journal.",
      },
      {
        title: "Calibrate, then run the study",
        text: "Calibration runs the baseline alone and saves the difficulty level where your model scores in the target band, so the study is not one every arm aces. The study then compares a baseline, generic advice and a candidate strategy on held-out packets.",
        code: "ardent --profile lab lucent calibrate\nardent --profile lab lucent study",
        note: "Each batch commits its forecasts before solving. A study makes a bounded number of model calls and there is one admitted study per profile.",
      },
      {
        title: "Read the evidence",
        text: "In the Cognitive Lab, refresh the evidence to inspect predictions, answers, source references, model identity and usage, or page through the same immutable events from the CLI with the study's task ID.",
        code: "ardent --profile lab lucent evidence TASK_ID",
        note: 'A candidate strategy is promoted only if it beats both comparators on held-out packets with no added regression losses. <a href="https://github.com/HiveMagnus/Lucent/blob/v0.3.2/ACCEPTANCE.md" target="_blank" rel="noopener noreferrer">The acceptance ledger</a> lists what has run live and what has fixture coverage only.',
      },
    ],
    guide: "/guides/lucent.md",
    guideLabel: "Lucent guide",
  },
  embermend: {
    label: "Embermend", kicker: "Security remediation", title: "Assess first. Authorize each change.",
    intro: "Add Embermend through the signed Hive installer, connect a compatible Magnus and start with bounded inventory. Each proposed mutation needs a published explanation and a matching decision or standing policy.",
    requires: [`Hive ${HIVE_SUITE_VERSION}, which pins Embermend ${pin("embermend")} with Magnus ${pin("magnus")}`, "Magnus from the same signed release, or an existing Magnus at that version with its explicitly scoped Embermend bridge", "An operator linked by issuer and subject with scoped Embermend access", "Approved inference and a rootless Magnus worker for code scanning"],
    steps: [
      { title: "Select the optional product", text: "Run the guided installer on a fresh installation and choose Embermend. Hive requires compatible Magnus, or a configured compatible external Magnus. For an existing installation, follow the upgrade guide and retain a verified backup and restore rehearsal.", code: "./hive.sh --release latest", note: "Embermend is off by default. Keep the exact signed release and immutable image references in the accepted configuration." },
      { title: "Start with scoped assessment", text: "Grant inventory and assessment only to the intended targets. Install reviewed versioned profiles and use the coordinator to assess. Unknown deployment exposure, unsupported checks and incomplete coverage remain visible.", note: "Magnus advertises actual capabilities; an unavailable action is a blocker. There is no direct SSH or arbitrary-shell fallback." },
      { title: "Review in HiveXUI", text: "Open Embermend to inspect the recommendation, exact revision, service impact and evidence. Approval, host changes, source writing, merge, artifact publication, deployment and recovery are separate permissions." },
      { title: "Verify the outcome", text: "Follow the retained operation through source, build and runtime verification. A successful command or healthy service alone does not close a security finding. Leave production mutation policy disabled until explicitly authorized." },
    ],
    guide: "/guides/embermend.md", guideLabel: "Read the Embermend guide",
  },
  hive: {
    label: "Hive",
    kicker: "Suite installer",
    title: "The install, one step at a time",
    intro:
      `Hive 4 installs an Ops server first, then one or more Agent servers that join it. Each has its own signed manifest and its own HTTPS origin. The one-line installers run these steps for you from a release tag: each clones the newest signed release into <code>~/.local/share/hive/releases</code>, verifies it against the publisher key it pins and opens guided setup. Follow them by hand to prepare a host yourself or to see what each one does. Hive's Bash controller installs what a signed release lists and refuses anything it cannot verify. Use the <a href="${HIVE_RELEASE_URL}" target="_blank" rel="noopener noreferrer">latest published suite release</a> or choose an exact version. Inference stays external and Hive only verifies endpoints.`,
    requires: [
      "Ubuntu 22.04 or 24.04, or Debian 12 or 13, on amd64 or arm64, with sudo",
      "2 CPUs, 4 GB of memory and 20 GB of disk on each server",
      "A DNS name for the browser address, with a certificate from Tailscale, your own CA or an ACME client",
      "Setup run as UID 1000 (usually the first account) or with sudo",
    ],
    steps: [
      {
        title: "Get the launcher",
        text: "Clone Hive. Its launcher selects the requested release and runs the matching tagged controller, which verifies the signed manifest and its controller source digest.",
        code: "git clone https://github.com/HiveMagnus/Hive.git hive && cd hive",
        note: `Each <a href="${HIVE_RELEASE_URL}" target="_blank" rel="noopener noreferrer">published release</a> attaches its manifest, signature and publisher key. To install from downloaded copies, first check that the key's SHA-256 fingerprint is <code>c0d0665a70969f37c8f1cffbdcf8e54df13626f8dbd4b5759a7c44843d86d1b2</code>, as in the release notes.`,
      },
      {
        title: "Install the prerequisites",
        text: "Guided local setup offers this step itself, with consent and no logout. To prepare a host yourself, the prerequisites script shows its plan, then installs Docker Engine and the Compose plugin from Docker's apt repository after checking its signing key, plus jq, OpenSSL, curl, git, iproute2 and the other tools hive.sh uses. It adds you to the docker group and creates the installation directory. It is safe to re-run.",
        code: "sudo ./scripts/install-prerequisites.sh --directory /opt/hive",
        note: "Log out and back in for the docker group, then run <code>./scripts/install-prerequisites.sh --check</code>. It refuses other distributions, other architectures and Docker from a snap. <code>--controller</code> installs only the tools on a machine that manages hosts over SSH.",
      },
      {
        title: "Get a certificate",
        text: "If Tailscale is already signed in with HTTPS Certificates enabled, guided setup can request this for you. Otherwise first install and sign into Tailscale, and enable MagicDNS and HTTPS Certificates in its admin console. On that host, this issues a certificate for the MagicDNS name into /etc/hive/tls, owned by you with an owner-only key. Otherwise bring your own certificate and key, or use an ACME client; Hive runs no ACME client itself.",
        code: "sudo ./scripts/console-certificate.sh tailscale",
        note: "Check your own files the way the installer will with <code>./scripts/console-certificate.sh check --cert FILE --key FILE --name NAME</code>.",
      },
      {
        title: "Set up the Ops server",
        text: "Use latest to select the published stable release, or replace it with an exact version. The launcher reports the version, verifies the signature, then asks for the installation name, directory, host, HTTPS origin, bind address and certificate files, a public CA certificate that validates the console certificate, and the networks allowed to reach it. With Tailscale, enter <code>tailscale</code> as the bind address to use the tailnet address. It never asks for a password on the command line. A setup that stopped after writing its configuration offers to continue with it.",
        code: "./hive.sh install --kind ops --release latest",
        note: `For example, <code>./hive.sh install --kind ops --release ${HIVE_SUITE_VERSION}</code> chooses that version. Use the matching release checkout for lifecycle commands and certificate renewal. If the launcher downloads one, it prints that retained path; otherwise keep using this checkout. Keep that directory. The signed services run as UID/GID 1000 (HiveXUI as 101).`,
      },
      {
        title: "Join an Agent server",
        text: "In HiveXUI Ops, open Agent servers and create a one-time join token. On the Agent server host, run the installer with the tenant ID, the Ops address, the public Ops CA certificate and the token. It prints the fingerprint of the new server's key and waits. Approve that exact fingerprint on Ops; only then do the products start.",
        code: "./hive.sh install --kind agents --release latest",
        note: "Compare the fingerprint the installer prints with the one Ops lists before you approve it. Then give each person a role on that server under Access. The installer offers to enroll the server's Magnus host agent with a token Ops issues for this server. Agent profiles run on Agent servers, never on Ops.",
      },
      {
        title: "Review the plan",
        text: "Setup shows a plan and applies it only after you confirm. To repeat or automate it, keep the installation JSON and run the same reviewed configuration. Planning does not contact hosts, and retries check the exact inputs.",
        code: "./hive.sh plan --config installation.json\n./hive.sh install --config installation.json",
        note: "Run these from the matching release checkout, with the installation file setup created. That keeps planning and applying on the same exact version. Secrets and identities are generated once into protected files. Existing data, configuration and model resources are never silently adopted or overwritten. Some upgrades need <code>--allow-migrations</code>, such as an Ops server upgrade from Hive 4.0.3 or earlier to 4.0.5 or later; see the guide and the compatibility matrix. An existing Hive 3 installation moves to Hive 4 by the split migration from 3.25.9, not by an upgrade.",
      },
      {
        title: "Open HiveXUI",
        text: "Visit the HTTPS origin you configured and sign in on Oathweave's page, with a passkey or your password and MFA code; re-authentication before a sensitive action goes there too. Each server has its own HiveXUI: the Ops console shows the Ops products, and an Agent server's console shows the products installed on that server.",
        code: "https://hive.example.com/",
        kind: "address",
        note: "The install ends by naming the HTTPS origin and the sign-in file: a fresh install stores the initial username and password in <code>/opt/hive/config/initial-credentials.env</code> on the identity host. <code>sudo ./scripts/console-certificate.sh schedule --config FILE</code> renews a Tailscale certificate weekly through <code>hive.sh tls-refresh</code>. An installation moved over with <code>hive.sh migrate-native</code> keeps its accounts and sets the administrator password once with a reset token; see the guide. Then create your own administrator in Oathweave with the IAM Administrator role and run <code>./hive.sh admin-access setup</code> to give it access to each installed product. <code>./hive.sh status --config installation.json</code> reports what is running and lists the setup steps still pending, which HiveXUI also shows to administrators.",
      },
    ],
    guide: "/guides/hive.md",
    guideLabel: "Hive installation guide",
  },
  magnus: {
    label: "Magnus",
    kicker: "Fleet manager",
    title: "Start with one host",
    intro:
      "A Hive Ops server runs Magnus as the fleet section of HiveXUI, at /fleet. To run Magnus without Hive, this published installer sets up the server and its own Next.js console on a single host, then gives you a path to add managed nodes.",
    requires: [
      "Linux with systemd",
      "Node.js 24.22.3+ or 26.13.1+",
      "Docker Compose or existing PostgreSQL and Redis",
    ],
    steps: [
      {
        title: "Initialize",
        text: "The installer creates a project in ~/.magnus, generates credentials and a self-signed certificate, and starts the server and console as systemd user services.",
        code: "npx @hivemagnus/magnus init",
        note: "User services start at boot only with lingering enabled: <code>loginctl enable-linger $USER</code>.",
      },
      {
        title: "Open the console",
        text: "Use the URL and login printed by the installer. The generated password is printed once, so save it. The self-signed certificate is for evaluation.",
        note: "This is the standalone path. In a Hive installation there is no separate Magnus UI to open: sign in to HiveXUI and choose Magnus.",
      },
      {
        title: "Add a node",
        text: "Register a Linux host in the console, then follow the agent setup instructions to enroll it once with a one-time token and start its service. From Magnus 3.0.0 no shared node secret is needed.",
        note: "Node registration and TLS configuration are host-specific. Follow the complete guide before enabling a remote agent.",
      },
    ],
    guide: "https://github.com/HiveMagnus/Magnus#quick-start-standalone",
    guideLabel: "Magnus installation guide",
  },
  cindertrace: {
    label: "Cindertrace",
    kicker: "Security investigations",
    title: "Run it on its own",
    intro:
      "In a Hive installation, Cindertrace is a section of HiveXUI. To run it alone, start its API, PostgreSQL, Redis and a gateway serving HiveXUI in local mode together. Local administrator login works without Hive or Magnus; collectors and integrations are opt-in.",
    requires: ["Node.js 24.22.3+ (24.x) or 26.13.1+ (26.x)", "npm and Git", "OpenSSL", "Docker Engine and Compose v2"],
    steps: [
      {
        title: "Get the reviewed release",
        text: "Clone the public repository at the current release into a new directory. Use a fresh environment for this walkthrough.",
        code: `git clone --branch v${pin("cindertrace")} https://github.com/HiveMagnus/Cindertrace.git cindertrace\ncd cindertrace\nnpm ci`,
        note: "Use the repository’s release notes when choosing a version. There is no npm installer for Cindertrace.",
      },
      {
        title: "Generate secrets and start",
        text: "Initialize this installation once, then build and start its services. Initialization generates unique secrets, an administrator password hash, a local TLS certificate and HiveXUI's runtime file.",
        code: "npm run init\ndocker compose up --build -d",
        note: "The initial login is written only to <code>state/initial-credentials.txt</code>. Keep it, <code>.env</code>, certificates, and state private. Initialization refuses to replace existing configuration.",
      },
      {
        title: "Open and configure",
        text: "Sign in with the generated local administrator login. The gateway serves HiveXUI in local mode, showing only Cindertrace's pages, and binds to loopback. Trust the generated local certificate for development; use your own certificate and explicit network settings for remote access.",
        code: "https://localhost:3444",
        kind: "address",
        note: "Source adapters start disabled. Configure sources before starting the optional collector. For later releases, use the dedicated upgrade command and recovery runbook linked in the guide.",
      },
    ],
    guide: "https://github.com/HiveMagnus/Cindertrace#install",
    guideLabel: "Cindertrace installation guide",
  },
  chattermost: {
    label: "ChatterMost",
    kicker: "Chat service",
    title: "Install the verified release bundle",
    intro:
      "ChatterMost ships as a versioned Compose distribution with a manager for setup and lifecycle operations.",
    requires: [
      "Linux AMD64 or ARM64",
      "Docker Engine and Compose v2.24+",
      "curl, tar, sha256sum, patched Python 3.11.4+",
      "An HTTPS reverse proxy and certificate",
    ],
    steps: [
      {
        title: "Get the release",
        text: "Download the pinned release and its checksum file into a new temporary directory. Keep the following steps in the same terminal.",
        code: `VERSION=${pin("chattermost")}\n` + 'DOWNLOAD_DIR="$(mktemp -d)"\ncd "$DOWNLOAD_DIR"\ncurl -fLO "https://github.com/HiveMagnus/ChatterMost/releases/download/v$VERSION/chattermost-$VERSION.tar.gz" &&\n  curl -fLO "https://github.com/HiveMagnus/ChatterMost/releases/download/v$VERSION/SHA256SUMS"',
      },
      {
        title: "Verify before setup",
        text: "Check the archive against the release's checksum list. The archive is extracted only if the check passes.",
        code: 'awk -v a="chattermost-$VERSION.tar.gz" \'$2 == a { print; found=1 } END { if (!found) exit 1 }\' SHA256SUMS > archive.sha256 &&\n  sha256sum --check archive.sha256 &&\n  tar xzf "chattermost-$VERSION.tar.gz"',
        note: "A matching hash shows the download is intact. To verify the publisher as well, use the optional <code>gh attestation verify</code> commands in the guide.",
      },
      {
        title: "Set up and start",
        text: "Before you run this, replace chat.example.com with the HTTPS origin your reverse proxy will serve. Setup refuses an existing directory, so use a new one outside a Git checkout.",
        code: 'INSTALL_DIR="$HOME/chattermost-installation"\n./chattermost-"$VERSION"/chattermost --directory "$INSTALL_DIR" setup --server-url https://chat.example.com &&\n  "$INSTALL_DIR/chattermost" --directory "$INSTALL_DIR" start',
        note: "The initial administrator login is in <code>$INSTALL_DIR/secrets/runtime.env</code>; keep it private. The bundle does not install a reverse proxy or certificate, so complete the HTTPS steps in the guide.",
      },
    ],
    guide:
      "https://github.com/HiveMagnus/ChatterMost/blob/main/docs/containers.md#install-a-release",
    guideLabel: "ChatterMost container guide",
  },
  ardent: {
    label: "Ardent + Emberfold",
    kicker: "Agent runtime",
    title: "Give an agent a durable home",
    intro:
      "Ardent is its own product with its own repository; Magnus can manage it on fleet hosts. Its package includes the pinned Emberfold library for context fitting; the separate Emberfold server is optional. To use Emberfold without Ardent, start from its repository.",
    requires: [
      "Node.js 24.22.3+ or 26.13.1+",
      "An OpenAI-compatible model endpoint or Codex App Server",
    ],
    steps: [
      {
        title: "Install and initialize",
        text: "Create the assistant profile and check what configuration is still needed.",
        code: "npm i -g @hivemagnus/ardent\nardent init --non-interactive\nardent doctor",
      },
      {
        title: "Connect a model",
        text: "Point the profile at your model server, then run doctor again. Settings and provider credentials stay in the profile’s private .env file.",
        code: "cat >> ~/.ardent/profiles/assistant/.env <<'EOF'\nARDENT_LLAMA_BASE_URL=http://127.0.0.1:8080/\nARDENT_LLAMA_MODEL=your-model-name\nEOF\nardent doctor",
        note: "Replace the URL and model name with your own. The guide also covers the Codex App Server.",
      },
      {
        title: "Talk and continue",
        text: "Start a session. Ardent uses Emberfold for context fitting and keeps its own durable task and checkpoint history.",
        code: "ardent chat",
        note: "For the management API, channels, and scheduled jobs, use <code>ardent gateway run</code> and the full guide.",
      },
    ],
    guide: "/guides/ardent.md",
    guideLabel: "Ardent guide",
  },
};

export const demoOrder: [DemoId, ...DemoId[]] = ["hive", "magnus", "ardent", "lucent", "embermend", "cindertrace", "chattermost"];
export function isDemoId(value: string | undefined): value is DemoId {
  return value !== undefined && Object.hasOwn(demos, value);
}
