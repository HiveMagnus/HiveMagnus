# Cindertrace: security investigations and response

> Standalone security operations: correlated cases, hashed evidence, investigation drafts, assurance, policies, and an auditable approval trail.

[Agent index](https://hivemagnus.com/llms.txt) · [Repository](https://github.com/HiveMagnus/Cindertrace) · [Current installation guide](https://github.com/HiveMagnus/Cindertrace/blob/main/docs/INSTALLATION.md) · [Releases](https://github.com/HiveMagnus/Cindertrace/releases)

## Choose an entry point

Use Cindertrace to investigate endpoint, network, identity, and application observations. In a Hive installation it is a section of [HiveXUI](https://hivemagnus.com/guides/hivexui.md), signed in through Oathweave with resource tokens, and [Hive](https://hivemagnus.com/guides/hive.md) {{hm.suite}} installs Cindertrace {{hm.version:cindertrace}} (pinned since {{hm.since:cindertrace}}) with its private PostgreSQL in the `full` profile, and `hive.sh add cindertrace` adds it to an existing installation. Fresh Hive setup starts its ingestion, dispatch and notification integrations disabled until you review them. When Oathweave is unavailable, HiveXUI's Cindertrace recovery sign-in uses Cindertrace's own local administrator. HiveXUI is Cindertrace's only UI: 0.8.0 removed its standalone console. It also runs on its own with its local administrator sign-in, PostgreSQL, and Redis; a standalone installation then serves HiveXUI in local mode, which shows only Cindertrace's pages. Hive and Magnus are optional. Collectors send signed observations directly to Cindertrace; sources and listeners must be explicitly configured. From Hive 3.15.0, when the ingress runs on Cindertrace's host and Cindertrace has no published endpoint, the controller sets `CINDERTRACE_TRUSTED_PROXIES=ingress`, so sign-in throttling and API rate limits apply to each browser rather than to the ingress.

Cindertrace owns security cases, evidence, correlation, investigations, assurance, policies, retention, audit, and approvals. Magnus owns fleet management and host execution. Existing `/security-fusion` pages and `/api/v1/security-fusion/*` API paths remain compatible.

## Install a fresh Compose stack on its own

Prerequisites: Git, npm, OpenSSL, Docker Engine with Compose v2, and Node.js 24.22.3 or later on the 24.x line, or 26.13.1 or later on the 26.x line. Use a fresh checkout and installation directory. The standalone example uses [`v0.12.1`](https://github.com/HiveMagnus/Cindertrace/releases/tag/v0.12.1). Review current upgrade requirements before moving an existing installation.

```bash
git clone --branch v0.12.1 https://github.com/HiveMagnus/Cindertrace.git cindertrace
cd cindertrace
npm ci
npm run init
docker compose up --build -d
```

Expected result: initialization writes unique installation secrets, an Argon2id administrator hash, a 90-day local TLS certificate and HiveXUI's `ui/runtime.json`. It refuses to overwrite an existing `.env`. From 0.10.0 it writes the Cindertrace setting names (`CINDERTRACE_PUBLIC_ORIGIN`, `CINDERTRACE_ADMIN_*`); the console-era `DASHBOARD_*` names keep working, and the API refuses to start when both spellings of a setting disagree. Compose starts the API, PostgreSQL, Redis, HiveXUI (the pinned `ghcr.io/cheftaco/hivexui` image, 0.17.0 in this release, static files only, with `/theme-boot.js` and a light theme that follows the viewer's system setting) and a small gateway from the Cindertrace image, applies migrations, and keeps database and Redis ports private to the Compose network.

Open `https://localhost:3444`. The gateway is the only published service and binds to loopback by default: it serves HiveXUI in local mode and forwards `/api/cindertrace/*` to the API's `/api/v1/*`, and the API owns the sign-in and its `cindertrace_session` cookie. Read the generated login privately from `state/initial-credentials.txt`. Trust the generated local certificate for development. For remote access, use your own CA-issued certificate, set `CINDERTRACE_PUBLIC_ORIGIN` to the exact HTTPS origin people open, and publish the gateway on your chosen interface in a `compose.override.yaml`, as the [installation guide](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/INSTALLATION.md#the-ui-hivexui-in-local-mode) describes. Keep certificate verification enabled. From 0.9.0 the API reads the browser's address from the gateway's `X-Forwarded-For` (Compose sets `CINDERTRACE_TRUSTED_PROXIES=gateway`), so sign-in throttling applies per browser; add any reverse proxy in front of the gateway to that setting. From 0.11.0 the API rate limit and the client address come from HiveCommon (`@hivemagnus/hive-common` 0.11.1) with the same `CINDERTRACE_TRUSTED_PROXIES` values, Redis keys, limits and 429 `RATE_LIMITED` answer; a Redis error inside the limiter now answers 503 `RATE_LIMIT_UNAVAILABLE` on the sign-in and API routes instead of letting the request through.

From 0.10.0, `CINDERTRACE_LOCAL_ACCOUNTS_JSON` adds local accounts with an Argon2id hash and the `ADMIN`, `OPERATOR` or `VIEWER` role beside the administrator, and each local account, the administrator included, can require a TOTP code. Signing in with a code through HiveXUI needs HiveXUI 0.13.0 or later; from 0.12.0 the pinned image is 0.17.0, and an installation that set `CINDERTRACE_UI_IMAGE` to another image keeps it. See [more local accounts](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/BROWSER_AUTH.md#more-local-accounts-roles-and-totp).

Source adapters begin disabled. After configuring admitted sources and their credentials, start the optional collector:

```bash
docker compose --profile collector up -d collector
```

From 0.10.0, the opt-in `backup` service writes and verifies an encrypted recovery archive every 24 hours and keeps the newest seven in `state/backups` on the installation's own disk; keep a copy of `SECURITY_BACKUP_ENCRYPTION_KEY` elsewhere and copy the archives off-host, as [scheduled backups](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/MIGRATION.md#scheduled-backups) describes:

```bash
docker compose --profile backup up -d backup
```

Do not publish `.env`, credentials, certificates, state, incident records, or live case captures. For an isolated synthetic demonstration, follow the repository's [demo instructions](https://github.com/HiveMagnus/Cindertrace#synthetic-demo) in a separate installation with no operational sources or credentials.

## Try the evolving investigation lab

The optional lab is a disposable three-stage investigation for people and external agents, using synthetic evidence. It runs without Hive, Magnus, external sources, or a model provider. Lab startup forbids external identity and integration settings, including Oathweave, so the lab serves HiveXUI in local mode with its own local administrator sign-in and is not reached through a suite installation. Use a **fresh separate checkout**; never initialize it over an operational installation. Labs initialized before 0.8.0 ran the retired console: initialize a new lab instead of upgrading one. The lab ships in the release above:

```bash
git clone --branch v0.12.1 https://github.com/HiveMagnus/Cindertrace.git cindertrace-lab
cd cindertrace-lab
npm ci
npm run init -- --lab
npm run lab -- up
```

Open `https://localhost:3445/security-fusion/lab`, sign in using this checkout's private `state/initial-credentials.txt`, then choose **Start investigation**. Initialization creates separate credentials, state, database volumes, TLS certificate, and a dedicated Compose project; it refuses existing configuration. The gateway binds to loopback.

1. **Suspicious login:** repeated authentication failures invite competing hypotheses; failures alone do not establish compromise.
2. **Benign explanation:** an approved automation change explains the retries. Revisit confidence while keeping other activity open to investigation.
3. **Corroborating activity:** a separate successful session, unauthorized privilege change, and suspicious outbound activity call for another revision and narrowly scoped containment review.

Save a revision before each evidence release and before completion. Record compromise confidence, what changed, structured assertions with evidence citations, next checks, and a containment choice. Freeform reasoning is unscored. Completion compares supported and unsupported assertions, tentative hypotheses, retractions, confidence changes, and unnecessary containment across revisions. It uses only evidence available at each revision and has no aggregate score. Existing case confidence is labeled **correlation confidence** separately from investigator compromise confidence.

Containment remains an explicitly labeled simulation: an ADMIN reviews the exact target, effect, evidence and expiry, then approves or rejects it. Approval expires after ten minutes and is consumed once; newer evidence or a revision invalidates pending plans. Simulated decisions never contact Magnus or enter the production action outbox. External collection, integrations, notifications and dispatch are disabled, and synthetic evidence does not alter integration health.

External agents use separate server-side read, draft and lab-control credentials through `CindertraceClient`. They can investigate and advance evidence, but cannot start runs or approve containment. Keep generated agent credentials in the lab's private state directory. See the [complete lab workflow and API](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/INVESTIGATION-LAB.md).

`npm run lab -- stop` preserves history; `npm run lab -- up` resumes it. Restarting an investigation creates a new run while retaining prior results. Destruction requires `npm run lab -- destroy NAME`, with the exact generated `COMPOSE_PROJECT_NAME`, and removes only that lab's containers and volumes. Local state and credentials remain until separately removed.

## Investigate and approve

ADMIN can access evidence and approve response plans. OPERATOR can investigate and request response review. From 0.10.0 VIEWER can read the overview summary, sources and policies, but not cases, events, entities, evidence or the inbox feed. Agent read and investigation-draft credentials cannot approve containment.

Response requires explicit confirmation of an exact immutable plan, expires after ten minutes, and is used once. From 0.9.0 approvals answer 503 `DISPATCH_DISABLED` while `SECURITY_DISPATCH_ENABLED` is not `true`, and undecided previews and approval requests are cancelled after ten minutes. From 0.10.0 two optional [approval safeguards](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/INTEGRATIONS.md#approval-safeguards), both off by default, require a recent sign-in (`SECURITY_APPROVAL_MAX_AUTH_AGE_SECONDS`) or a different administrator from the one who requested the action (`SECURITY_APPROVAL_DISTINCT_APPROVER=true`). Unknown outcomes require review and are never automatically replayed. Host response controls require a configured Magnus bridge, managed-node admission, explicit allowlists, protected targets, and an opted-in managed agent. Installing Cindertrace alone does not install a host agent or enable response.

## Optional integrations

- **Oathweave and Emberpath:** sign-in and scoped identity audit and routing security metadata. Security export uses scoped OAuth client credentials; the retired static-token fallback is not supported. From 0.11.0 the collector caches its Oathweave client-credentials tokens (the Hive `security-exporter` client and the suite audit export clients) through HiveCommon and renews them before they expire, instead of fetching one on every poll; a request answered 401 fetches a new token and retries once. The token URLs stay HTTPS-only, and a `HIVE_IAM_SECURITY_URL` with embedded credentials or a fragment, or a `SECURITY_COLLECTOR_AUDIT_OATHWEAVE_URL` with a query or fragment, now stops the collector at startup.
- **Magnus:** inventory, durable observations, summaries and links, and explicitly approved restart, isolation, or release through its response bridge. Fleet operations remain independent of Cindertrace availability. From 0.12.0 a node Magnus leaves out of its inventory export because it cannot safely target it (`skipped[]`, reason `agent_tls_required` or `invalid_target`) is recorded as skipped and stays ineligible for new actions (409 `TARGET_NOT_READY`); `GET /api/v1/security-fusion/inventory` reports the sync `status` (`unconfigured`, `paused`, `pending`, `healthy`, `degraded` or `error`) with counts by reason, and `/overview`, `/summary` and `/metrics` carry the same state. Magnus sends `skipped[]` from 3.7.0; with an earlier Magnus the sync works as in 0.11.0. A case anchored on a host or address that matches exactly one current inventory node also joins an open case under that node's other names, and the collector marks Embermend audit records that name a Magnus node as `vulnerable-host`, `execution-failed` or `execution-unknown` signals. From Hive 3.17.0 the suite configures Cindertrace's Magnus inventory wherever it runs both; with an external Magnus, the upgrade writes `SECURITY_INVENTORY_TOKEN_SHA256` to `config/.initializer/external-magnus.env`, to be copied into that Magnus's environment before restarting it, or the inventory sync reports failing. See [inventory sync status](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/INTEGRATIONS.md#inventory-sync-status) and Hive's [Cindertrace's Magnus inventory](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#cindertraces-magnus-inventory-from-3170).
- **Suite products:** from 0.5.0 Cindertrace serves an event feed for the HiveXUI inbox, and from 0.6.0 its collector can pull the audit exports of HiveMem, HiveSkills, Ardent Project Studio and Embermend, and from 0.12.0 also Proser's (source `proser`, which an existing installation first adds to the collector's `allowedSources` in `SECURITY_FUSION_COLLECTOR_CREDENTIALS_JSON`; it needs a Proser release with the audit export). Hive {{hm.suite}} still leaves that suite audit collection off. From 0.10.0 `/sources` reports each audit source's last poll, and Cindertrace serves its own audit as HiveAuditRecord v1 at `GET /api/v1/audit/export`, for an ADMIN or the endpoint-scoped `SECURITY_AUDIT_EXPORT_TOKEN_SHA256` credential; from Hive 3.15.0 the Hive Registry advertises it as the `audit.v1` capability. See [Cindertrace's own audit](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/INTEGRATIONS.md#cindertraces-own-audit). From Hive 3.12.0 the collector can also run inside the installation as the optional managed `cindertrace-collector` component, for sources outside it such as a logging host's Loki; no profile selects it. See the [Hive guide](https://hivemagnus.com/guides/hive.md#fleet-hosts-and-security-events).
- **Sources:** Wazuh, UniFi, NetFlow/IPFIX, Tailscale, Loki, and ChatterMost/Mattermost adapters. Only configured inputs and listeners run. ChatterMost/Mattermost audit export excludes message bodies. From 0.8.1 one `LOKI_QUERY` should select every stream of a UniFi gateway: UniFi Network 11 no longer logs firewall hits as syslog lines, so the collector also reads IPFIX or NetFlow v9 flows decoded by GoFlow2 (`-format json`) as `netflow` events, plus `unifi_dns` activity for port 53, with sampled and estimated volumes, and UniFi CEF lines (Activity Logging to a SIEM server) on the Loki path. A watched source whose polls succeed but that has had no event for `SECURITY_FUSION_QUIET_AFTER_HOURS` hours (default 6, `0` turns it off) reports `degraded`; `SECURITY_FUSION_QUIET_SOURCES` lists the watched sources (default `netflow`). See [UniFi gateway streams in Loki](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/docs/INTEGRATIONS.md#unifi-gateway-streams-in-loki).
- **Agents:** the server-side Cindertrace adapter supports scoped reads and investigation drafts. Keep its credentials server-side.

Follow the [integration guide](https://github.com/HiveMagnus/Cindertrace/blob/main/docs/INTEGRATIONS.md) for exact scope and configuration requirements.

## Upgrade an existing installation

For 0.13.1, also review the 0.13.0 requirements in the [tagged changelog](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/CHANGELOG.md). Non-loopback UDP ingestion needs an explicit sender allowlist, and configured collector secrets must be at least 32 characters.

Use the dedicated upgrade command from a trusted Cindertrace checkout. Review a release and resolve its tag to an immutable 40-character commit. Replace `COMMIT` and `/opt/cindertrace` with the selected revision and your installation directory.

```bash
npm run upgrade -- --to COMMIT --project-dir /opt/cindertrace --dry-run
```

Expected result: the tool builds the selected source and checks the installation before downtime. Follow the [upgrade runbook](https://github.com/HiveMagnus/Cindertrace/blob/main/docs/UPGRADING.md) to resume the resulting upgrade record and activate it. It covers Compose installations, frozen encrypted backups, independent restore verification, additive migration reruns, health checks, and interrupted upgrades. From 0.8.0 the command upgrades Compose installations only; native systemd installations are no longer supported and move to Compose through a verified backup and restore.

0.12.0 adds one additive migration, `20261128000000_inventory_skipped_targets` (two nullable columns on `security_targets`), which `npm run upgrade` applies; the schema profile stays `cindertrace-v2` and `release.json` still declares `rollbackCompatible=false`. A Hive suite upgrade to a release that pins it needs `--allow-migrations` for it: the suite's preflight runs Cindertrace's `--verify-current`, which fails on a pending migration. The managed upgrade also moves the `ui` service to HiveXUI 0.17.0. The 0.11.0 API runs on the migrated database, but 0.11.0's `--verify-current` refuses the extra migration row, so after a code-only rollback upgrade forward to a release with this migration; see the [changelog](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/CHANGELOG.md#0120---2026-11-29). 0.11.0 added no migration or setting change. Before upgrading from 0.9.x to 0.10.0 or later, read the 0.10.0 [upgrade notes](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/CHANGELOG.md#0100---2026-11-26). 0.10.0 adds one additive migration (`source_poll_stats`), so run that upgrade with migrations allowed, and a Hive suite upgrade from a release that pinned an earlier Cindertrace needs `--allow-migrations`; `release.json` declares `rollbackCompatible=false`, so going back to 0.9.x means a verified restore of the pre-upgrade backup. The API now stops at startup on invalid settings and on a `DASHBOARD_*` setting that disagrees with its `CINDERTRACE_*` name, and refuses the retired console's HS256 tokens: `SECURITY_CONSOLE_TOKEN_SECRET` is no longer read, and a script that minted such tokens must sign in instead. The managed upgrade moves the `ui` service to the HiveXUI image the release pins and records it as `CINDERTRACE_UI_IMAGE` in `.env`; a `compose.override.yaml` that sets the `ui` image itself stops the upgrade. From 0.9.0 it adds `CINDERTRACE_TRUSTED_PROXIES=gateway` to `.env` when that is not set.

Moving a standalone 0.7.x installation to 0.8.0 is a one-time manual step, because the standalone console is replaced by the `ui` and `gateway` services and the upgrade command refuses that layout change. Follow [From 0.7.x to 0.8.0](https://github.com/HiveMagnus/Cindertrace/blob/v0.8.0/docs/UPGRADING.md#from-07x-to-080): make and verify a recovery backup, stop the old services and check out `v0.8.0`, create HiveXUI's `ui/runtime.json`, edit `.env` as it lists (including `CINDERTRACE_BROWSER_AUTH_ENABLED=true`), then start 0.8.0 with `--remove-orphans`. 0.8.0 adds no database migration, and Hive suite installations are unaffected because they never ran that console.

Rollback keeps current state and requires reviewed application compatibility. After new writes, reconcile current state; do not restore a stale database or automatically replay uncertain host effects. Database engine or deployment-layout changes require a separate rehearsed migration.

## Full instructions

- [Installation and TLS](https://github.com/HiveMagnus/Cindertrace/blob/main/docs/INSTALLATION.md)
- [Upgrade and recovery command](https://github.com/HiveMagnus/Cindertrace/blob/main/docs/UPGRADING.md)
- [Migration, backup, and restore](https://github.com/HiveMagnus/Cindertrace/blob/main/docs/MIGRATION.md)
- [Privacy and data handling](https://github.com/HiveMagnus/Cindertrace/blob/main/PRIVACY.md)
- [Security model and private reporting](https://github.com/HiveMagnus/Cindertrace/blob/main/SECURITY.md)
- [Repository instructions](https://github.com/HiveMagnus/Cindertrace/blob/main/AGENTS.md)

## Source review

Reviewed 2026-11-05 against tag `v0.2.1`, commit `36d3a00e0e9588cf87128226083fc804d64d9a49`: [README](https://github.com/HiveMagnus/Cindertrace/blob/36d3a00e0e9588cf87128226083fc804d64d9a49/README.md), [lab workflow and API](https://github.com/HiveMagnus/Cindertrace/blob/36d3a00e0e9588cf87128226083fc804d64d9a49/docs/INVESTIGATION-LAB.md), [installation](https://github.com/HiveMagnus/Cindertrace/blob/36d3a00e0e9588cf87128226083fc804d64d9a49/docs/INSTALLATION.md), [integrations](https://github.com/HiveMagnus/Cindertrace/blob/36d3a00e0e9588cf87128226083fc804d64d9a49/docs/INTEGRATIONS.md), [upgrade runbook](https://github.com/HiveMagnus/Cindertrace/blob/36d3a00e0e9588cf87128226083fc804d64d9a49/docs/UPGRADING.md), `docs/OATHWEAVE.md`, `docs/OATHWEAVE_CONSOLE.md` and the package Node engines. The tag contains the lab implementation reviewed earlier at `0368abb6779c0c715e1dc00f7f346b2253f5f040` and the HiveXUI placement reviewed at `dfca27f77ae2d34625069a641c906e2f77f28f86`; the lab, installation and upgrade docs are unchanged since then. Both the normal installation and the lab now check out the release tag. The lab adds schema profile `cindertrace-v2`, which declares `rollbackCompatible=false`: before upgrading an existing `v0.1.0` installation, prepare a verified restore and review the target schema, as the upgrade runbook says. License: Apache-2.0.

Release update, 2026-12-04: [Hive 3.25.0](https://github.com/HiveMagnus/Hive/releases/tag/v3.25.0). Cindertrace applies retention in bounded, resumable batches and pairs deleted events with their receipts. Review the 0.13.0 UDP binding and collector credential requirements for standalone upgrades. [Tagged release notes](https://github.com/HiveMagnus/Cindertrace/blob/v0.13.1/CHANGELOG.md).

Earlier release records for this guide are kept in the site repository's [cindertrace release records](https://github.com/HiveMagnus/HiveMagnus/blob/main/docs/release-records/cindertrace.md); what each Cindertrace release changed is in its [changelog](https://github.com/HiveMagnus/Cindertrace/blob/main/CHANGELOG.md).
