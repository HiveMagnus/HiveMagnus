# HiveSkills

> The skills registry for agents: a digest-verified archive API with immutable releases, channels, assignments and audited distribution.

[Agent index](https://hivemagnus.com/llms.txt) · [Repository](https://github.com/HiveMagnus/HiveSkills) · [README](https://github.com/HiveMagnus/HiveSkills#readme)

**{{hm.version:hiveskills}} in Hive {{hm.suite}}.** Standalone Compose uses the current HiveSkills image. Existing managed installations still use their pinned launcher for upgrades and rollback. The registry uses shared SQLite version and transaction checks.

## Responsibility

The registry distributes authenticated manifests and immutable archives. It is unrelated to the [Hive Registry](https://hivemagnus.com/guides/hive.md#hive-registry), which catalogs one installation's products. Approved host deployment runs through Magnus jobs and agents with a dedicated endpoint-scoped grant that cannot run arbitrary commands or administer the fleet.

## In a Hive installation

In Hive 4, HiveSkills runs on Agent servers, never on the Ops server; both profiles of the Agent server manifest include it. [Hive](https://hivemagnus.com/guides/hive.md) {{hm.suite}} installs HiveSkills {{hm.version:hiveskills}} (pinned since {{hm.since:hiveskills}}) as a digest-pinned image on each Agent server (`./hive.sh install --kind agents`). Its catalogue, archive and assignment screens are in the Agent server's [HiveXUI](https://hivemagnus.com/guides/hivexui.md), which is its only UI: HiveSkills retired its own web UI in 1.6.0. Native host mappings are prepared separately and are never activated by installation alone.

On an Agent server the installer sets `OATHWEAVE_AUDIENCE=hiveskills@<serverId>` and `HIVE_SKILLS_EXECUTOR_MODE=pull`; see [Agent servers, pull mode and format 7](#agent-servers-pull-mode-and-format-7). Browser sign-in to a linked registry uses the person's Ops assignment to that server and explicit Skills permissions. Local account mappings made before a split still identify the migrated operators.

## Pinned releases

Releases are immutable, so a definition can pin a skill to an exact version and digest. From 1.9.0 (`skills.pinned-release.v1`), `GET /v1/skills/:slug/releases/:version` returns one release by exact version, promoted or not: its `sha256`, archive `size`, `notes`, Hermes `compatibility`, the `channels` it is promoted on, `archiveUrl` and `createdAt`, and `GET /v1/skills/:slug/releases/:version/archive` also serves releases that are not promoted, with `X-Content-SHA256`. Both need an enrolled target (`?target=` with its bearer token, only for skills the target is assigned) or a registry administrator; anonymous callers get `401` from the metadata route, and the archive route still serves anonymously only the release promoted on the requested channel. Releases of a disabled skill are not served. The archive route now checks the stored bytes against the release digest before serving any archive and answers `500` without the bytes when they differ. Magnus 3.3.0 uses these routes for pinned skill installs. No storage change. From 1.10.0, the pinned-release metadata also reports `signature` and `advisory`, and an archive download of an advised release carries `X-Release-Advisory: deprecated|yanked`. From 1.9.1, `GET /health/live`, `GET /health/ready` and `GET /healthz` also list `capabilities: ["skills.pinned-release.v1"]`, so a Magnus without the Hive Registry can tell from the liveness probe that pinned releases are served; every other field, status code and header is unchanged.

## Signed releases and request limits

HiveSkills 1.10.0 adds two additive migrations, `managed-format-4` (release advisories) and `managed-format-5` (release signatures), so a suite upgrade from an earlier release needs `--allow-migrations`; 1.11.0 and 1.11.1 keep `managed-format-5`. Hive 3.15.0 declares `hiveskills-managed-format-5`. Older binaries still read that data; `managed-format-6` below changes that.

- Publisher-signed releases: a release can carry an Ed25519 publisher signature (`scripts/sign-release.mjs` generates keys and signs), given at upload or attached later with `PUT /admin/skills/:slug/releases/:version/signature`. The registry checks it against `HIVE_SKILLS_PUBLISHER_KEYS`, and with `HIVE_SKILLS_REQUIRE_SIGNED_RELEASES=true` refuses unsigned uploads.
- Pinning the same `HIVE_SKILLS_PUBLISHER_KEYS` in a Hermes bridge's environment (`~/.config/hive-skills/bridge.env`) makes that host refuse the whole sync, before downloading or activating anything, unless every release it is about to install is signed by a pinned key. That includes releases published earlier and the bundled HiveMem seed, which is unsigned: sign them before pinning keys. From 1.11.0 the bridge also checks skills installed before the keys were pinned and reports an unsigned one, or with `HIVE_SKILLS_UNSIGNED_INSTALLED=quarantine` moves it out of the gateway and fails the sync. Redeploy the bridge to agent hosts (`scripts/deploy-hermes-agent.sh`) after upgrading to get these checks; without pinned keys nothing changes.
- Request bodies are limited per route: a release upload may be 70 MiB as JSON or 50 MiB as a raw `application/gzip` archive, an agent receipt 256 KiB, from 1.12.0 a signed revocation list 1 MiB, and every other body, `POST /auth/login` included, 64 KiB (`413` above it).
- Errors use the suite envelope `{"error":{"code","message","requestId"}}`, so a client that read `error` as a string reads `error.message`. `GET /health/live` and `GET /healthz` report `release` as the package version instead of `1.2.2`.
- One client address may fail sign-in 10 times in 5 minutes across every account, then gets `429` with `Retry-After`; behind a reverse proxy set `HIVE_SKILLS_TRUSTED_PROXIES` (exact addresses, CIDR ranges or the `loopback`, `private` and `linklocal` presets), which the Hive controller sets. Oathweave bearer sign-in is not throttled.
- Releases can carry a `deprecated` or `yanked` notice (`PUT /admin/skills/:slug/releases/:version/advisory`); they stay immutable and downloadable, and a yanked release cannot be promoted. Opt-in canary automation (`HIVE_SKILLS_CANARY_PROMOTE_AFTER`, `HIVE_SKILLS_CANARY_AUTO_ROLLBACK`) is off by default.

## Revocations, transparency log and format 6

HiveSkills 1.12.0 (Hive 3.17.0 and later) adds `managed-format-6`: three additive tables, `revocation_lists`, `transparency_log` and `release_signature_keys`, whose rows the database refuses to update or delete. Release rows are untouched, but the data is readable only by 1.12.0 and later. Hive declares `hiveskills-managed-format-6`, so every suite upgrade from a release before 3.17.0 needs `--allow-migrations`: the installer runs HiveSkills' `migrate` on the rehearsal copy, then once on the stopped live store. It is one-way: a code-only rollback to 3.16.0 or earlier is refused, and the verified pre-upgrade backup is the way back. Upgrade to 3.17.1, not the withdrawn 3.17.0; see Hive's [Suite 3.17.0](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3170-hiveskills-format-6-cindertraces-magnus-inventory-and-embermend-jobsrecover) and [Suite 3.17.1](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3171-environment-values-as-docker-compose-reads-them) notes.

- **Transparency log.** Every release publication, signature attached later, revocation list and skill deletion is appended to a hash-chained log in the same transaction as the change; each entry and the head are signed by the registry's log key. On first start the registry creates that key as `transparency-log-key.pem` (mode `0600`) in its data directory, or at `HIVE_SKILLS_TRANSPARENCY_KEY_FILE`, and records existing releases as `backfilled`. Backups of the data directory now hold that private key: protect them like the rest of the installation's secrets, and rotate the key as the README's [Transparency log](https://github.com/HiveMagnus/HiveSkills/blob/v{{hm.version:hiveskills}}/README.md#transparency-log) section describes if one leaks. A version the log ever recorded cannot be uploaded again, even after its skill was deleted (`409`). `GET /v1/transparency/head` and `GET /v1/transparency/entries` serve it.
- **Signed revocation lists.** A revocation authority key, pinned with `HIVE_SKILLS_REVOCATION_KEYS` separately from the publisher keys, signs a list of revoked publisher keys and releases (`node scripts/sign-release.mjs sign-revocations`); `PUT /admin/revocations` accepts only a newer, unexpired, signed list, and `GET /v1/revocations` serves it to enrolled targets and administrators. Publishing withdraws every revoked release from its channels. A Hermes bridge with `HIVE_SKILLS_REVOCATION_KEYS` in `bridge.env` verifies the list on every run, fails closed without one, refuses revoked releases and quarantines installed ones (`HIVE_SKILLS_REVOKED_INSTALLED=report` only reports them); set the keys there only after the registry serves a list, and redeploy the bridge to get the checks. See [Revocations](https://github.com/HiveMagnus/HiveSkills/blob/v{{hm.version:hiveskills}}/README.md#revocations).
- **Signature overview.** `GET /admin/signatures` lists the pinned keys, every release's signature status, the current revocation list and the log head; health bodies add the capabilities `skills.revocations.v1` and `skills.transparency-log.v1`.

## Agent servers, pull mode and format 7

HiveSkills 1.15.0 retires push execution and the SSH deployment worker. Standalone registries can serve archives with execution disabled. Linked Agent servers use pull mode.

- **Token audience.** `OATHWEAVE_AUDIENCE` is the one audience accepted on Oathweave user and service tokens (default `hiveskills`). A Hive 4 Agent server sets `hiveskills@<serverId>`, so a token issued for another server's HiveSkills is refused. Any other value, another product's audience included, stops the start. See [token audience](https://github.com/HiveMagnus/HiveSkills/blob/v{{hm.version:hiveskills}}/docs/OATHWEAVE.md#token-audience).
- **Pull mode.** Set `HIVE_SKILLS_EXECUTOR_MODE=pull`. Magnus leases approved deployments from the linked registry with a scoped Oathweave token. Remove `HIVE_SKILLS_MAGNUS_EXECUTOR_JSON`, `HIVE_SKILLS_DEPLOY_SCRIPT` and obsolete worker overrides before upgrading.
- **Pull mode rules.** Pull mode needs the per-server audience, refuses `HIVE_SKILLS_MAGNUS_EXECUTOR_JSON`, turns the legacy SSH worker off and offers only enabled targets. A lease lasts `HIVE_SKILLS_PULL_LEASE_SECONDS` (default `180`, 30 to 900). The registry ID defaults to the server ID from the audience and can be set with `HIVE_SKILLS_REGISTRY_ID`; a posture report that names another registry is refused with `409`. A job whose outcome is uncertain is reconciled, never replayed. See [Pull mode: Magnus fetches deployments](https://github.com/HiveMagnus/HiveSkills/blob/v{{hm.version:hiveskills}}/README.md#pull-mode-magnus-fetches-deployments).
- **Format 7.** Migration `managed-format-7` adds two side tables, for pull-mode leases and reported readiness. Job rows are unchanged, and older binaries ignore the tables. The Hive {{hm.suite}} Agent server manifest declares `hiveskills-managed-format-7`. Standalone, apply it with `migrate` (or `HIVE_AUTO_MIGRATE=true`) when upgrading.

## Run it on its own

HiveSkills ships only as a container image, from 1.14.0 published as `ghcr.io/hivemagnus/hiveskills` (releases up to 1.13.1 were published as `ghcr.io/cheftaco/hiveskills`). It is not on npm: npm resolves `@hivemagnus/hive-skills` to `1.2.2`, the legacy line from the Hive repository. Requires Docker and OpenSSL. The registry always serves HTTPS: put a certificate and key covering its public URL in `tls/` as `server.crt` and `server.key`, readable by the container's `node` user (uid 1000).

```bash
umask 077
cat > skills.env <<EOF
NODE_ENV=production
HIVE_AUTO_MIGRATE=true
HIVE_SKILLS_PUBLIC_URL=https://localhost:4030
HIVE_SKILLS_DATA_DIR=/data/skills
HIVE_SKILLS_SESSION_SECRET=$(openssl rand -hex 32)
HIVE_SKILLS_ADMIN_USERS=admin
HIVE_SKILLS_TLS_CERT_FILE=/config/tls/server.crt
HIVE_SKILLS_TLS_KEY_FILE=/config/tls/server.key
NODE_EXTRA_CA_CERTS=/config/tls/server.crt
EOF
docker run --rm -v hiveskills-data:/data -v "$PWD/tls:/config/tls:ro" \
  --env-file skills.env ghcr.io/hivemagnus/hiveskills:{{hm.version:hiveskills}} check
docker run -d --name hiveskills -p 127.0.0.1:4030:4030 -v hiveskills-data:/data \
  -v "$PWD/tls:/config/tls:ro" --env-file skills.env ghcr.io/hivemagnus/hiveskills:{{hm.version:hiveskills}}
```

Expected result: `check` validates TLS, configuration and storage without creating state and reports `Result: ready to start`. Once the container is healthy, `curl --cacert tls/server.crt https://localhost:4030/healthz` reports readiness, and a fresh install starts with an empty catalog and creates its transparency log key in the `hiveskills-data` volume; `docker exec hiveskills node dist/cli.js seed` adds the bundled HiveMem skill, which is unsigned. The image does not include PAM, so the OS-authenticated operator sign-in is not available in a container; the catalog, manifest and archive APIs work without it, and the suite signs administrators in through Oathweave. There is no web UI: `GET /` serves a static page pointing to HiveXUI, or redirects there when `HIVEXUI_URL` is set.

## Source review

Reviewed 2026-11-06 against `main` commit `aa4fa782509912a95584738d12b3e4b343b19dc9`, documentation added after tag `v1.3.1`: [README](https://github.com/HiveMagnus/HiveSkills/blob/aa4fa782509912a95584738d12b3e4b343b19dc9/README.md). The commands follow its container example and were run with throwaway containers against the image the [1.3.1 release](https://github.com/HiveMagnus/HiveSkills/releases/tag/v1.3.1) publishes, which is the image Hive installs. Original attribution and migration history are preserved. License: Apache-2.0.

Release update, 2026-12-23: [Hive 4.1.1](https://github.com/HiveMagnus/Hive/releases/tag/v4.1.1). Standalone Compose uses the current HiveSkills image. Existing managed installations still use their pinned launcher for upgrades and rollback. The registry uses shared SQLite version and transaction checks.

Earlier release records for this guide are kept in the site repository's [hiveskills release records](https://github.com/HiveMagnus/HiveMagnus/blob/main/docs/release-records/hiveskills.md); what each HiveSkills release changed is in its [changelog](https://github.com/HiveMagnus/HiveSkills/blob/main/CHANGELOG.md).
