# ChatterMost: agent guide

> A self-hosted, Mattermost-compatible chat backend for channels, DMs, threads, official clients, and agent conversations.

[Agent index](https://hivemagnus.com/llms.txt) · [Repository](https://github.com/HiveMagnus/ChatterMost) · [Current installation runbook](https://github.com/HiveMagnus/ChatterMost/blob/main/AGENTS.md#installation-runbook-for-agents)

**{{hm.version:chattermost}} in Hive {{hm.suite}}.** Chat accepts PDF and non-macro DOCX files up to 10 MiB each. Download documents to read them. Standalone browser users can sign in through a configured Oathweave portal. Keep the server and migration images on the same release.

## Prerequisites

- A new Linux AMD64 or ARM64 installation, with Docker Engine access.
- Compose v2.24+ (or v5), patched Python 3.11.4+, `curl`, `tar`, and `sha256sum`.
- An HTTPS origin, reverse proxy, and certificate. The default app listener is loopback port 8065; setup does not install a proxy or certificate.
- A new installation directory outside any Git worktree, owned by the managing account.

The distribution includes PostgreSQL, persistent files, and optional Redis for abuse counters. It requires one application writer. It does not require Node, a source checkout, or a registry login. Existing installations use their current manager and the upgrade guide.

## Verify and install release {{hm.version:chattermost}}

This block follows the download, checksum and setup steps of the [container runbook](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/containers.md#install-a-release) and adds a restrictive umask, a check that the installation directory is new, and a temporary download directory. The managers bundled with 0.13.2 and earlier fetch releases from the repository's former GitHub address and stop at the first download or verification; the 0.14.0 manager names `HiveMagnus/ChatterMost`. For an installation whose manager predates the move, the runbook's [Manager after the GitHub move](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/containers.md#manager-after-the-github-move) runs the manager from a clone of the repository instead. Replace `https://chat.example.test` with the actual HTTPS origin before running. Run the complete block in one shell:

```bash
set -eu
umask 077
VERSION={{hm.version:chattermost}}
INSTALL_DIR="$HOME/chattermost-installation"
test ! -e "$INSTALL_DIR"
DOWNLOAD_DIR="$(mktemp -d)"
cd "$DOWNLOAD_DIR"
curl --fail --location --remote-name "https://github.com/HiveMagnus/ChatterMost/releases/download/v$VERSION/chattermost-$VERSION.tar.gz"
curl --fail --location --remote-name "https://github.com/HiveMagnus/ChatterMost/releases/download/v$VERSION/SHA256SUMS"
awk -v archive="chattermost-$VERSION.tar.gz" '$2 == archive { print; found=1 } END { if (!found) exit 1 }' SHA256SUMS > archive.sha256
sha256sum --check archive.sha256
tar xzf "chattermost-$VERSION.tar.gz"
./chattermost-"$VERSION"/chattermost --directory "$INSTALL_DIR" setup --server-url https://chat.example.test
"$INSTALL_DIR/chattermost" --directory "$INSTALL_DIR" start
"$INSTALL_DIR/chattermost" --directory "$INSTALL_DIR" status
```

Supply verified trusted-proxy CIDRs through `--trusted-proxies` at setup when you know them. From 0.11.0 the entries may be separated by commas or spaces and may use the presets `loopback`, `private` and `linklocal`, and a malformed entry, such as one with an empty prefix (`192.0.2.0/`), stops startup with an `Invalid TRUSTED_PROXIES entry` error.

Expected result: the archive checksum reports `OK` before extraction; setup creates a fresh installation with unique credentials and pinned image digests; `start` launches the stack; `status` reports its state. Read the initial administrator credentials privately from `$INSTALL_DIR/secrets/runtime.env`. Preserve that file and the database password; do not publish the installation directory.

The [container guide](https://github.com/HiveMagnus/ChatterMost/blob/main/docs/containers.md#install-a-release) also documents optional GitHub publisher attestation verification. Complete its HTTPS/WebSocket reverse-proxy setup; from 0.7.1 the proxy must set `X-Forwarded-For` from the connection's real client address on every location, the WebSocket one included, because rate limits and WebSocket ceilings count against that address. Then verify browser login and a real message before treating installation as complete. Setup does not install a host service or backup schedule.

## Upgrade a standalone installation

Use the manager from the verified target bundle for an existing installation. The 0.15.0 manager accepts 0.9.0, 0.14.2, 0.14.3 and 0.14.4 directly. From 0.13.0, 0.13.2 or 0.14.0, go through 0.14.2. From 0.12.2 or 0.12.3, first install 0.13.2 and then 0.14.2. Older versions follow the [supported paths](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/upgrading.md). Download and verify the target bundle, then take the backup required by the [upgrade procedure](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/upgrading.md#container-upgrade-procedure):

```bash
./chattermost-{{hm.version:chattermost}}/chattermost --directory /srv/chattermost upgrade {{hm.version:chattermost}}
```

Read each step's upgrade notes before running it, because two of them permanently delete data, one can stop startup and one needs free disk:

- **0.8.0** enforces channel retention limits, including **Retention days** values the Policy form saved in earlier releases without applying them. About a minute after startup, and then hourly, it deletes older posts and their files in those channels. List and clear unwanted limits while still on the old release, as the [0.8.0 upgrade notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#upgrade-notes-for-080) describe. From 0.9.0 only system admins can set a limit, and a thread is purged only when its newest post is older than the limit.
- **0.9.0**'s first sweep removes the attachment files of posts deleted earlier and uploads older than a week that no post references; set `ORPHAN_UPLOAD_GRACE_HOURS=0` before upgrading to keep them. Post `order` lists are newest first, the container health check calls `/health/ready`, and the import helper no longer accepts `--token` ([0.9.0 upgrade notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#upgrade-notes-for-090)).
- **0.10.0** hashes new and changed passwords with scrypt and replaces each bcrypt hash at that account's next sign-in, so roll back only to 0.9.x; `PASSWORD_HASHING=bcrypt` keeps the earlier behaviour. Deleting a thread's root now deletes its replies, including other people's ([0.10.0 upgrade notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#upgrade-notes-for-0100)).
- **0.11.0** rate-limits through HiveCommon 0.11.1 (`@hivemagnus/hive-common`): the budgets, settings, routes and the Mattermost 429 body with `Retry-After` are unchanged, and Redis counters keep their one-minute window; without Redis each budget refills continuously. `TRUSTED_PROXIES` is parsed strictly: an entry with an empty prefix, such as `192.0.2.0/`, used to be read as `/0` and trusted every address, and now stops startup, so the upgrade fails its readiness check and the manager restarts the previous release. Check `TRUSTED_PROXIES` in `secrets/runtime.env` first and write the intended prefix (for example `192.0.2.0/24`), keeping the file's mode 600. Rolling back to 0.10.0 or 0.9.0 is compatible ([0.11.0 upgrade notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#upgrade-notes-for-0110)).
- **0.12.0** adds the expansion-only migration `202611280000_runtime_entity` (`schema_generation` stays 1). At its first start it copies posts, edit history, reactions, file records, audit and supervision events from the single `RuntimeState` document into one `RuntimeEntity` row each, in one transaction, before it reports ready, and keeps the old document as a mirror (rewritten at clean shutdown and every `LEGACY_STATE_MIRROR_SECONDS`, default 300), so the database grows by about the size of its current state: keep at least twice the size of the backup's `database.dump` free, plus the usual backup space. `rollback` to 0.11.0, 0.10.0 or 0.9.0 keeps the messages written since the upgrade. Unread and mention counts per member start with this release ([0.12.0 upgrade notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#upgrade-notes-for-0120) and [upgrade guide](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/upgrading.md#upgrading-to-0120-moves-history-into-per-entity-rows)).
- **0.13.0** changes what the sign-in limit settings count (failed sign-ins per account and client address), and stops uploads on an installation where **File upload** under System was ever switched off: switch it on before upgrading to keep uploads. New channel names must be unique per team; existing channels that share a name keep working ([0.13.0 upgrade notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#upgrade-notes-for-0130)).

0.13.2 adds a paging index to the entity history created by 0.12.0. Its PostgreSQL rollback mirror runs at clean shutdown by default. Set a positive `LEGACY_STATE_MIRROR_SECONDS` to retain periodic mirroring. Check the [0.13.2 release notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#changes-in-0132) before rolling back.

0.14.0 adds no database migration. It adds two settings, `OATHWEAVE_AUDIENCE` (default `chattermost`) and `OATHWEAVE_NATIVE_ISSUERS` (default none); with both unset, sign-in behaves as before. It adds the suite audit export `GET /api/v1/audit/export` (HiveAuditRecord v1) for Cindertrace's collector, which accepts only Oathweave service tokens with `chattermost:audit:read` and is off until Oathweave is configured. It audits more membership, team role and channel changes, and keeps the newest 10,000 security audit entries apart from the newest 2,000 other entries, so chat activity no longer pushes sign-ins and administration out of the audit log ([0.14.0 release notes](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/releases.md#changes-in-0140)).

## Connect an agent

For an existing Hermes Agent, retain its model/provider settings and configure its bundled Mattermost platform plugin:

```bash
hermes gateway setup
```

Select **Mattermost**, set `MATTERMOST_URL` to the ChatterMost HTTPS origin, supply the bot token privately as `MATTERMOST_TOKEN`, and set `MATTERMOST_ALLOWED_USERS` to the intended human users' 26-character IDs. The seeded bot token is in the protected installation credentials; do not paste the file into logs or documentation.

For a new gateway:

```bash
hermes gateway run
```

Restart an existing gateway through its current supervisor instead. Keep one gateway per bot token. Verify a human-to-bot DM and its reply; channels require a bot mention by default. Ardent can also use its optional Mattermost channel, configured in the [Ardent guide](https://hivemagnus.com/guides/ardent.md).

## Interfaces and limits

Mattermost-compatible REST lives under `/api/v4`; WebSocket events use `/api/v4/websocket`. Connect official clients using the HTTPS origin, without an API path. From 0.9.0, mobile background push works through an operator-configured push proxy (`PUSH_NOTIFICATION_SERVER`, off by default; see [mobile push](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/clients.md#mobile-push)); calls, upstream server plugins/marketplace and SSO are not implemented. ChatterMost keeps its small included web UI, which the official desktop app loads and recovery relies on. ChatterMost is independently developed; Mattermost, Inc. does not affiliate with, endorse, or sponsor it.

## In a Hive installation

In [Hive](https://hivemagnus.com/guides/hive.md) 4, ChatterMost runs on Agent servers, never on the Ops server: Hive {{hm.suite}} pins ChatterMost {{hm.version:chattermost}} (since {{hm.since:chattermost}}) with its private PostgreSQL in the `full` profile of the signed Agent server manifest ([`releases/agents/{{hm.suite}}.json`](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/releases/agents/{{hm.suite}}.json)); the `core` profile leaves it out. The browser interface is a section of [HiveXUI](https://hivemagnus.com/guides/hivexui.md) on that Agent server. An Oathweave identity is exchanged for a short native session; existing user IDs, roles, memberships and Mattermost sessions remain product-owned. From 0.14.0 an Agent server sets `OATHWEAVE_AUDIENCE` to `chattermost@<serverId>`, the audience the Ops Oathweave issues for that server, and a verified Ops user whose token names the server gets a local chat account with standard chat permissions at first sign-in. An existing account mapping is preserved. A standalone or Hive 3 installation still needs an explicit mapping to an existing user ([Oathweave integration](https://github.com/HiveMagnus/ChatterMost/blob/v{{hm.version:chattermost}}/docs/oathweave.md)). On a Hive 3 installation, from Hive 3.15.0 `hive.sh add chattermost` adds ChatterMost and its PostgreSQL to a running installation. Also on Hive 3, from ChatterMost 0.7.0 an optional loopback-only administrator provisioning API, enabled by its own purpose secret, lets `hive.sh admin-access setup` create a separate native account for a suite administrator with a permanent receipt; it never adopts an existing account or infers an Oathweave link, and needs no SQL migration. From Hive 3.12.6, when the ingress runs on ChatterMost's host and ChatterMost publishes no port of its own, the controller sets ChatterMost's `TRUSTED_PROXIES` to the pinned suite network (`console.networkSubnet`) or to the private ranges Docker assigns, so ChatterMost's per-address sign-in, sign-up and WebSocket limits apply to each browser rather than to the ingress. Hive 3.15.0 upgrades a suite ChatterMost from 0.7.2 to 0.10.0 in one step instead of through the stepping stones, since the stored layout and Prisma migrations are unchanged, but the retention purge, the attachment sweep and scrypt hashing above still apply. Before upgrading, read the ChatterMost part of Hive's [Suite 3.15.0 upgrade notes](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3150-product-security-round); they give the suite's query for affected channels and set `ORPHAN_UPLOAD_GRACE_HOURS=0` in `config/chattermost.env` to keep old uploads. Hive 3.16.0 moves a suite ChatterMost and its migrator to 0.11.0 without a database migration; the controller writes `TRUSTED_PROXIES` as CIDR ranges, which 0.11.0 accepts, so check `config/chattermost.env` before upgrading only if you edited it (see Hive's [Suite 3.16.0 upgrade notes](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3160-hivecommon-011-across-the-suite)). Hive 3.17.0 (withdrawn; use 3.17.1) moves it to 0.12.0: on a full installation its migration runs through the signed initialization, verified on the restored copy first, so every upgrade to 3.17.x needs `--allow-migrations`, and ChatterMost's first start then copies its history into per-entity rows before it reports ready, so keep at least twice the size of ChatterMost's part of the last backup free on its host (see Hive's [Suite 3.17.0 upgrade notes](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3170-hiveskills-format-6-cindertraces-magnus-inventory-and-embermend-jobsrecover)).

## Full instructions

- [Container installation](https://github.com/HiveMagnus/ChatterMost/blob/main/docs/containers.md)
- [Hermes setup](https://github.com/HiveMagnus/ChatterMost/blob/main/docs/hermes-compatibility.md)
- [API compatibility](https://github.com/HiveMagnus/ChatterMost/blob/main/docs/compatibility.md)
- [Upgrades and recovery](https://github.com/HiveMagnus/ChatterMost/blob/main/docs/upgrading.md)
- [Repository instructions](https://github.com/HiveMagnus/ChatterMost/blob/main/AGENTS.md)

## Source review

Reviewed 2026-11-05 against tag `v0.4.1`, commit `8962cebeca1473957e2358a22c2855c106b85303`: [README](https://github.com/HiveMagnus/ChatterMost/blob/8962cebeca1473957e2358a22c2855c106b85303/README.md), [container guide](https://github.com/HiveMagnus/ChatterMost/blob/8962cebeca1473957e2358a22c2855c106b85303/docs/containers.md), [agent runbook](https://github.com/HiveMagnus/ChatterMost/blob/8962cebeca1473957e2358a22c2855c106b85303/AGENTS.md) and [Oathweave integration](https://github.com/HiveMagnus/ChatterMost/blob/8962cebeca1473957e2358a22c2855c106b85303/docs/oathweave.md). The installation block matches the runbook at that tag. The [0.4.1 release](https://github.com/HiveMagnus/ChatterMost/releases/tag/v0.4.1) attaches `chattermost-0.4.1.tar.gz` and `SHA256SUMS`, and the archive's line in `SHA256SUMS` matches both the asset digest GitHub reports and the downloaded file. Release `0.4.1` is pinned intentionally. Follow current docs for later versions. License: Apache-2.0.

Release update, 2026-12-23: [Hive 4.1.1](https://github.com/HiveMagnus/Hive/releases/tag/v4.1.1). Chat accepts PDF and non-macro DOCX files up to 10 MiB each. Download documents to read them. Standalone browser users can sign in through a configured Oathweave portal. Keep the server and migration images on the same release.

Earlier release records for this guide are kept in the site repository's [chattermost release records](https://github.com/HiveMagnus/HiveMagnus/blob/main/docs/release-records/chattermost.md); what each ChatterMost release changed is in its [release notes](https://github.com/HiveMagnus/ChatterMost/releases).
