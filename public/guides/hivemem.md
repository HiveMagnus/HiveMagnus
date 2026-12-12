# HiveMem

> Long-term memory for agents: storage and retrieval, sessions, a knowledge graph, consolidation, webhooks and workspaces, with separate memory types for what an agent learns about itself.

[Agent index](https://hivemagnus.com/llms.txt) · [Repository](https://github.com/HiveMagnus/HiveMem) · [API reference](https://github.com/HiveMagnus/HiveMem/blob/main/HIVEMEM_API.md)

## Responsibility

HiveMem gives agents, IDE tools and runtimes one server-side system for remembering, backed by Qdrant. Workspaces own access and private records remain account-bound. TypeScript and Python SDKs and the Hermes memory provider retain native machine credentials. Its credentials, storage formats, migrations and backups stay independent of other products.

## In a Hive installation

In Hive 4, HiveMem and its private Qdrant run on Agent servers, never on the Ops server; both profiles of the Agent server manifest include them. [Hive](https://hivemagnus.com/guides/hive.md) {{hm.suite}} installs HiveMem {{hm.version:hivemem}} (pinned since {{hm.since:hivemem}}) as a digest-pinned image on each Agent server (`./hive.sh install --kind agents`). Its screens are in the Agent server's [HiveXUI](https://hivemagnus.com/guides/hivexui.md): memory search, sessions, webhooks, graph evidence, conflicts, consolidation and queue operations, limited by workspace. A Hive 3 installation, where HiveMem was part of the core profile, moves to Hive 4 by the [split migration](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/SPLIT_MIGRATION.md) from 3.25.9, not by an in-place upgrade.

Each Agent server's HiveMem accepts only tokens issued for that server: the installer sets `OATHWEAVE_AUDIENCE=hivemem@<serverId>` (HiveMem 1.16.0; default `hivemem`), the one audience accepted on Oathweave user and service tokens, so a token for another server's HiveMem is refused. A standalone or Hive 3 installation still needs an explicit issuer and subject mapping to an existing agent ID. On a linked Agent server, a verified Ops user token that names the server and grants HiveMem permissions creates a separate local operator record on first use; an existing account mapping still selects that account, within the token's granted scopes. See [token audience](https://github.com/HiveMagnus/HiveMem/blob/v1.16.0/docs/OATHWEAVE.md#token-audience).

Hive 4.0.2 and later can activate reviewed HiveMem and Qdrant stores from a stopped Hive 3 installation on a newly joined Agent server, without fresh product initialization, so the stores keep their accounts; see [activating reviewed recovered product stores](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/AGENT_SERVERS.md#activating-reviewed-recovered-product-stores).

From 1.8.0, a loopback-only administrator provisioning endpoint lets the installer create a separate HiveMem principal for an administrator, with a durable receipt; Hive 3's `hive.sh admin-access setup` (from 3.11.0) uses it. It is off unless the installation owner configures its own purpose-scoped secret, never adopts or resets an existing principal and issues no memory credential.

From 1.9.0, `hivemem-server rename-agent --from OLD --to NEW` moves everything an agent ID owns to another ID: memories (private ones into the new owner's collections, with their vectors), endorsements, sessions, episodes, conclusions, queue jobs, webhooks, workspace ownership and membership, operation receipts and the agent record with its credential state. The old ID keeps a disabled record, so its remaining tokens are refused, and an `agent.rename` audit record is exported. `--dry-run` and `--verify` are read-only and work while HiveMem runs; the rename itself needs HiveMem stopped, is journaled and idempotent, and refuses a target that already owns data unless `--allow-existing-target` is given. Hive 3.12.0 uses it in a signed initialization that moves data owned by `hive-router`, Emberpath's former memory principal, to `emberpath` on installations migrated from the native Hive Router, and from Hive 3.12.1 the re-link that follows also re-issues HiveMem's own `HIVEMEM_ADMIN_TOKEN` when it was issued for `hive-router` (same role, scope and remaining lifetime); see [Renaming an agent](https://github.com/HiveMagnus/HiveMem/blob/v1.9.0/ts-core/README.md#renaming-an-agent) and the [Hive guide](https://hivemagnus.com/guides/hive.md#upgrade).

## API behaviour from 1.10.0

HiveMem 1.10.0 to 1.16.0 keep the storage format (`managed-format-1`), so HiveMem itself adds no migration to a suite upgrade. What callers and operators see changes:

- `GET /v1/health` reports `release` as the package version (for example `1.13.0`), no longer the frozen `1.2.2`; update monitoring that compared it.
- Side-effecting `POST` routes accept an `Idempotency-Key` header (alias `X-Idempotency-Key`). A repeated key from the same principal replays the first 2xx answer with `Idempotent-Replayed: true`; a different request under the same key is `422`, a concurrent one `409`. Records live in the server process for 24 hours and a restart forgets them. The TypeScript SDK 1.3.0 and later and the repository's Python SDK send a key on every POST and retry only with one; against a server older than 1.10.0 turn keys off (`idempotencyKeys: false`, `idempotency_keys=False`), because it ignores them and a retry can write twice.
- From 1.11.0, error bodies carry the suite envelope `error: { code, message, requestId }` beside the unchanged `detail`, and search, context, chat and conflict-scan requests are limited to 600 per principal per minute (`429` with `Retry-After`; `HIVEMEM_SEARCH_RATE_LIMIT_PER_MINUTE`, `0` turns it off). Workspace import, `POST /v1/admin/workspaces/{id}/import`, loads a workspace export, as a dry run by default.
- From 1.11.0, the write-recovery journal `pending-write.json` can be written in a second format (`{"version":2,...}`). Releases before 1.11.0 refuse to start on it, so before a downgrade start the newer release once to finish any interrupted checkpoint; in the suite, the pre-upgrade backup is the way back.
- From 1.12.0, Oathweave tokens get 5 seconds of clock tolerance (`HIVEMEM_OATHWEAVE_CLOCK_TOLERANCE_SEC`, 0-60) and a userinfo answer is reused for 3 seconds (`HIVEMEM_OATHWEAVE_SESSION_CACHE_MS`, 0-5000), so a browser sign-out can take up to 3 seconds to reach HiveMem. Set either to `0` for the earlier exact checks. A revoked browser token is refused on every request.
- From 1.13.0, memories can have the types `self_knowledge` and `developmental`, `confidence_reason` on a create or an update is recorded instead of ignored (a `PUT` that changes `confidence` appends `{at, actor_agent_id, old_confidence, new_confidence, reason, source}` to `confidence_provenance`), and agent records (`GET /v1/agents`, `GET /v1/agents/{id}`) list `memory_counts` for all five types in both scopes, with new keys such as `private_self_knowledge`. See [the next section](#self-knowledge-and-developmental-memories).

## Self-knowledge and developmental memories

From 1.13.0, two memory types beside `episodic`, `semantic` and `procedural` record what an agent learns about itself: `self_knowledge` is a belief about the agent's own behaviour, held with the `confidence` its writer gave it, and `developmental` is an event in how the agent changed, such as a study, a promotion, a rollback or a refutation. Both are accepted wherever a memory type is: create and batch create, episode messages, the `type` filter of search and browse, conflict queries and workspace import. Every retrieval answer carries the record's `type`, `confidence` and `confidence_provenance`, so a client can tell a self-assessment from an established fact, and HiveMem never treats one as a fact:

- **Reasoning jobs skip them.** Consolidation, dream, representation and session-summary reasoning, and the scheduled consolidation scan, never turn them into conclusions, merge them into semantic memory, promote them or rescore them. Their type, confidence and provenance stay as written; only their writer changes them.
- **Contradictions stay relationships.** A `contradicts` relationship from or to one of them is not opened as a conflict to resolve (`GET /v1/conflicts`); the `conflict_scan` job result counts it as `reflective_contradictions`.
- **Lineage.** A newer version of a belief names the one it replaces in the `supersedes` field at create; the older memory leaves current recall. `GET /v1/memories/{id}/graph?include_history=true` returns the lineage in one request: superseded versions as nodes and each `supersedes` field as an edge. Send `Idempotency-Key` on each create so a retry replays instead of writing twice.
- **Storage and downgrade.** Both types are stored in the episodic collections of their scope with the type in the payload, so no collection is created or renamed, and backups, containment checks and agent rename are unchanged. A server older than 1.13.0 answers `422` to a client that sends either type, and after a downgrade it reads stored ones as `episodic` (the payload keeps the real type), so its reasoning jobs may read them again.

In the suite, Ardent 3.8.0 and later (Hive {{hm.suite}} stages Ardent {{hm.version:ardent}}) can write an agent's development records with these types; against a HiveMem without them it writes an `episodic` memory with `metadata.memory_kind` instead. [Lucent](https://hivemagnus.com/guides/lucent.md), Ardent's optional self-model extension, keeps private projections of its development records in HiveMem. Neither released SDK names the two types yet: `@hivemagnus/hivemem-sdk` 1.4.0 on npm and the Python SDK's `python-sdk-v1.4.0` tag (it is not on PyPI) both predate 1.13.0, and the type names are in the repository's SDK sources at `v1.13.0`. See [Self-knowledge and developmental memories](https://github.com/HiveMagnus/HiveMem/blob/v1.16.0/HIVEMEM_API.md#self-knowledge-and-developmental-memories) in the API reference, with a request example.

## Workspace access

From 1.7.0, editing or moving a memory (`PUT /v1/memories/{id}`) needs write access to the workspace it is in and, when it moves, to the destination; a member demoted to viewer can no longer edit content. Only an administrator can create the `default` workspace record: without a record the default workspace stays open to every agent for reading and writing, and an existing record is unaffected. From 1.11.0, administering the implicit `default` workspace (purge, prune, workspace import, actor-credential enrollment and `all_members` webhooks) needs the admin role; to delegate it, create the `default` workspace record and add the delegate as a workspace admin. `*` is refused as a workspace ID. Another agent's profile summarises only the memories the caller can read; the agent itself and administrators still see the full profile. Collection names do not change, except that private memories of an agent ID Qdrant cannot use in a collection name (one containing `:`, for example) get an encoded name.

## Run it on its own

HiveMem ships only as a container image, from 1.16.0 as `ghcr.io/hivemagnus/hivemem` (releases up to 1.15.2 are at `ghcr.io/cheftaco/hivemem`; the Qdrant image below is still published under `ghcr.io/cheftaco`). It is not on npm: npm resolves `@hivemagnus/hivemem-server` to `1.2.2`, the legacy line from the Hive repository. Requires Docker and OpenSSL. This keeps Qdrant on a private Docker network and publishes HiveMem on loopback only:

```bash
umask 077
cat > hivemem.env <<EOF
HIVEMEM_JWT_SECRET=$(openssl rand -hex 32)
HIVEMEM_QDRANT_URL=http://hivemem-qdrant:6333
HIVE_AUTO_MIGRATE=true
HIVE_HEALTH_URL=http://localhost:18790/v1/health/ready
EOF
docker network create hivemem
docker run -d --name hivemem-qdrant --network hivemem -v hivemem-qdrant:/qdrant/storage \
  ghcr.io/cheftaco/hive-qdrant:1.18.3-3
docker run --rm --network hivemem --env-file hivemem.env ghcr.io/hivemagnus/hivemem:1.16.0 check
docker run -d --name hivemem --network hivemem -p 127.0.0.1:18790:18790 \
  -v hivemem-data:/data --env-file hivemem.env ghcr.io/hivemagnus/hivemem:1.16.0
```

Expected result: `check` reports `Result: ready to start`, and once the container is healthy, `curl http://127.0.0.1:18790/v1/health/ready` reports readiness. Without an OpenAI-compatible embeddings endpoint, HiveMem uses deterministic lexical retrieval. Mint an access token with `docker run --rm --env-file hivemem.env ghcr.io/hivemagnus/hivemem:1.16.0 issue-token --subject operator --role admin`. The image listens on every interface inside the container, so keep the port published on loopback as shown. This listener is plain HTTP; serve HTTPS as the README describes before exposing it. HiveMem has no dashboard of its own: on this standalone path use its REST API, and in the suite use HiveXUI. `GET /dashboard` returns only a placeholder page; the `/dashboard/login` and `/dashboard/api/*` compatibility routes remain for existing callers.

## Source review

Reviewed 2026-11-06 against `main` commit `7f382cc05192f07ab1761d0e93754f404449d0c0`, documentation added after tag `v1.3.1`: [README](https://github.com/HiveMagnus/HiveMem/blob/7f382cc05192f07ab1761d0e93754f404449d0c0/README.md), [server README](https://github.com/HiveMagnus/HiveMem/blob/7f382cc05192f07ab1761d0e93754f404449d0c0/ts-core/README.md) and [architecture](https://github.com/HiveMagnus/HiveMem/blob/7f382cc05192f07ab1761d0e93754f404449d0c0/APP_ARCHITECTURE.md). The commands follow the README's container example and were run with throwaway containers against the image the [1.3.1 release](https://github.com/HiveMagnus/HiveMem/releases/tag/v1.3.1) publishes, which Hive 2.0.0 and 2.0.1 installed. Original attribution and migration history are preserved. License: Apache-2.0.

Release update, 2026-12-11: [Hive 4.0.6](https://github.com/HiveMagnus/Hive/releases/tag/v4.0.6). In Hive 4, HiveMem and its Qdrant run on Agent servers. HiveMem 1.16.0 adds `OATHWEAVE_AUDIENCE` (an Agent server sets `hivemem@<serverId>`), and a linked Agent server creates a local operator record for an assigned Ops user on first use. [Tagged release notes](https://github.com/HiveMagnus/HiveMem/blob/v1.16.0/CHANGELOG.md).

Earlier release records for this guide are kept in the site repository's [hivemem release records](https://github.com/HiveMagnus/HiveMagnus/blob/main/docs/release-records/hivemem.md); what each HiveMem release changed is in its [changelog](https://github.com/HiveMagnus/HiveMem/blob/main/CHANGELOG.md).
