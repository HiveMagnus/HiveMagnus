# Embermend

Embermend tracks continuous hardening and vulnerability remediation for Magnus-managed hosts and applications. Use its recommendations and decisions in HiveXUI. Magnus remains responsible for enrollment, capability admission, isolated execution, resource ownership and receipts.

## Install

Install it with a signed Hive release. In Hive 4, Embermend runs on the Ops server, beside the Magnus server it works through. It is an optional component of the signed Ops manifest ([`releases/{{hm.suite}}.json`](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/releases/{{hm.suite}}.json)): neither Ops profile selects it, and the Agent server manifest does not contain it. The tested combination is the one a signed release pins: Hive {{hm.suite}} pins Embermend {{hm.version:embermend}} (since {{hm.since:embermend}}) with Magnus {{hm.version:magnus}}, which speaks Embermend protocol 1. The manifest requires Magnus, Oathweave and HiveXUI in the same installation as Embermend; every Ops server runs all three. Embermend's README still names its oldest supported combination (Hive 3.2.2 with Magnus 2.5.0); a newer installation should use the current release, not that minimum.

```sh
git clone https://github.com/HiveMagnus/Hive.git hive && cd hive
./hive.sh install --kind ops --release latest
```

The launcher verifies the signed Ops manifest and matching controller. Replace `latest` with an exact compatible release when reproducing an installation. The guided Ops installer installs the Ops `core` profile and does not ask about Embermend, and Hive's [Embermend setup page](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/EMBERMEND.md) at this release still describes selecting it during Hive 3 setup. Follow the [Hive guide](/guides/hive.md) for prerequisites, TLS, protected configuration and recovery. Inference services and model storage remain external.

A Hive 3 installation that already runs Embermend moves to Hive 4 through the [split migration](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/deployment/SPLIT_MIGRATION.md) from signed Hive 3.25.9, not through an in-place upgrade; the Ops server keeps the original installation ID, origin and directory. The 3.25.9 release pinned Embermend 0.8.1 and Hive {{hm.suite}} pins {{hm.version:embermend}}. Embermend 0.9.0 adds no database migration.

The rest of this section is the upgrade history of Hive 3 installations. For an existing installation, update its reviewed configuration, retain a verified backup and restore rehearsal, and use the owning installer's upgrade path with explicit migration approval. The 3.2.2 signed release also verifies and repairs the omitted database-format registration that can affect a new Embermend selection in 3.2.0. It refuses unknown database majors, runtime receipts or failed checksums. Embermend 0.3.0 adds a database migration, so upgrading an installation that already includes Embermend from a release before 3.6.0 needs `--allow-migrations`; see the [Hive guide](/guides/hive.md#upgrade). Embermend 0.5.0 adds the additive migration `list_paging`, which Hive 3.15.0 applies through Embermend's signed initialization, so an upgrade from Hive 3.14.x also needs `--allow-migrations`. Read Hive's [Suite 3.15.0 notes](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3150-product-security-round) first: from Embermend 0.4.0, queued work and scheduled occurrences whose stored operator grant no longer matches `EMBERMEND_IDENTITY_GRANTS` fail with an `ACTOR_*` code or are blocked, so review the `job.authority-*` and `schedule.blocked` audit entries after the upgrade. From 0.5.0 an identity-provider outage answers 503 `IDENTITY_PROVIDER_UNAVAILABLE` instead of 401, the API health check reads `/health/ready`, which checks PostgreSQL, and list endpoints page with cursors. Embermend 0.7.0 (Hive 3.17.0; 3.17.0 is withdrawn, use 3.17.1) adds no migration. The upgrade gives the operator's reviewed Embermend grant `jobs:recover` after the pre-upgrade backup, when the grant is exactly the one fresh setup or `admin-access` wrote; `post-upgrade` (or `./hive.sh console-clients add`) widens the `hivexui-embermend` browser policy and adds `embermend:jobs:recover` to the `SUITE_ADMIN` role in Oathweave, so sign out of HiveXUI and in again afterwards. A grant or policy you changed by hand is kept and named. Embermend 0.6.1 and earlier refuse a grants list that names a permission they do not know, so a rollback or restore to a release pinning 0.6.1 takes `jobs:recover` out of the reviewed grant before it starts that Embermend, and refuses while a hand-written grant still names it. See Hive's [Embermend `jobs:recover`](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#embermend-jobsrecover-from-3170). Embermend 0.8.0 (Hive 3.23.0) adds the migration `20261203000000_ingesting_actor` and 0.8.1 (Hive 3.25.0) an occurrence paging index, so both upgrades need `--allow-migrations`. From 0.8.0 every dispatch rechecks the current authority of whoever approved the plan (`AUTHORIZER_AUTHORITY_REVOKED` when it is gone), an operator's approval is usable for at most 72 hours (`EMBERMEND_APPROVAL_MAX_HOURS`), a grants file that stops loading fails closed after `EMBERMEND_AUTHORITY_RELOAD_GRACE_SECONDS` (default 300), and a coordinator or integration grant that holds `ingest` together with `propose`, `execute` or `publish-explanation` is refused at sign-in.

## Start with assessment

Link the existing Oathweave operator by issuer and subject. Grant only the intended Embermend operations and application/target scopes; a broad role name is neither automatic approval nor a reason to reject an otherwise valid identity. A useful starting grant is `read`, `evidence` and `assess`. Browser permission ceilings and receiving-product grants both apply. Grants come from `EMBERMEND_IDENTITY_GRANTS` or, from 0.5.0, a grants file (`EMBERMEND_IDENTITY_GRANTS_FILE`) that the API and worker reload within seconds; removing or narrowing a grant stops the operator's stored work too. From 0.6.0 operator authority can instead come from Oathweave roles (`EMBERMEND_AUTHORITY_SOURCE=oathweave`); it is opt-in, the default stays the grants list, and Embermend's changelog says it is not yet exercised against a live Oathweave installation. From 0.7.0 the narrower operator-only `jobs:recover` (Oathweave `embermend:jobs:recover`) allows reconciling an unknown job (`POST /api/v1/jobs/{id}/reconcile`) without `recover`: it only observes the original work and cannot authorize or dispatch a recovery action, and a coordinator or integration grant carrying it is refused at sign-in. `GET /api/v1/schedules` lists the schedules in the caller's scope with `read`.

Publish reviewed, versioned profiles through an authorized operator, then request an assessment through the coordinator. Magnus must advertise the actual capabilities of each enrolled target. Missing support blocks the affected operation. Initial production rollout uses bounded inventory and assessment; it does not enable production mutation policies.

Ubuntu 24.04, GitHub TypeScript/JavaScript monorepos and Docker Compose are the reference targets. Vendor OVAL and supported Trivy assessments retain feed versions and applicability decisions. The custom scanner reports candidates and coverage; focused tests, supported static evidence or technical review must validate a defect and its repair. Missing results never close unexamined work.

## Explain, decide and verify

The Embermend section of HiveXUI shows a concise recommendation, exact revision, service impact, progress and evidence. Its durable explanation must be published before covered mutation. An explicit matching decision or deterministic standing policy authorizes only the bound targets, revision, parameters or patch, action versions and impact.

Preparation, branch/PR writing, host changes, merge, artifact publication, deployment, exception acceptance and recovery are separate permissions. The Ardent plugin supplies typed investigation and planning tools (from 0.6.1 also on npm as `@hivemagnus/embermend-ardent-plugin`; from 0.7.0 with `embermend_job_reconcile`, offered only in direct tasks and only with an operator credential); coordinator credentials cannot approve their own work or edit standing policy. In Hive 4, Ardent profiles run on Agent servers and Embermend on the Ops server. From 0.9.0 a profile on a linked Agent server reads Embermend through the Ops Magnus Agent listener: set `EMBERMEND_MAGNUS_READER_URL` to that listener's `/api/v1/embermend-read` endpoint and `EMBERMEND_MAGNUS_READER_TOKEN` to the scoped credential issued for the profile, keep both in the profile's protected environment, and remove the separate Embermend and OAuth credential settings for that profile. This configuration registers the read tools. On the Ops side, Magnus accepts the credential only when its hash is in the file that `MAGNUS_EMBERMEND_READER_CONFIG` names, bound to the profile's node and Agent server; see Magnus's [read relay](https://github.com/HiveMagnus/Magnus/blob/v4.6.0/docs/embermend.md#read-relay-on-hive-ops).

Campaigns retain ordering, canaries, disruption limits and pause state. Source correction, build success, immutable image publication, deployed correction, security verification and operational health remain separate facts. Unknown outcomes retain their original operation identities; recovery never silently repeats them. Credential exposure stays outstanding until the owning system proves invalidation and required consumer migration.

## Inference and optional integrations

Configure an approved Codex local CLI, Claude local CLI, network llama.cpp server or OpenAI-compatible endpoint. Credentialed inference and provider brokers stay outside repository sandboxes. Rootless Magnus workers execute repository code with bounded resources, restricted egress and no management credentials or host sockets.

Cindertrace, ChatterMost, HiveMem and HiveSkills are optional. Their absence does not disable core remediation. Embermend has no separate endpoint agent, standalone host-management mode or direct SSH fallback.

## Evidence and limits

The [acceptance ledger](https://github.com/HiveMagnus/Embermend/blob/main/docs/ACCEPTANCE.md) records the supported reference journeys, fault recovery, signed installation/restore proof and scoped production assessment. These are bounded demonstrations, not a claim that every host, deployment or file is assessed or secure. Unknown deployment exposure and unsupported coverage remain explicit. Public screenshots use synthetic documentation data.

- [Source and installation status](https://github.com/HiveMagnus/Embermend)
- [Inference configuration](https://github.com/HiveMagnus/Embermend/blob/main/docs/INFERENCE.md)
- [Provider authorization](https://github.com/HiveMagnus/Embermend/blob/main/docs/GITHUB_PROVIDER_AUTH.md)
- [Recovery semantics](https://github.com/HiveMagnus/Embermend/blob/main/docs/RECOVERY.md)

## Source review

Reviewed 2026-11-12 against Embermend `v0.1.0`, source
`f92a580e92e687cf105dec77a4b9d503b65e7215`, its product specification,
inference guide, provider authorization, recovery guide and acceptance ledger.
The compatible installer is reviewed against signed Hive `v3.2.2`,
Magnus `v2.5.0`, Oathweave `v2.2.0` and HiveXUI `v0.3.0`.
Signed Hive `v3.3.0` keeps Embermend 0.1.0, Magnus 2.5.0 and Oathweave 2.2.0
unchanged and pins HiveXUI 0.4.0.
The public example uses no operational configuration or credentials.

Operational acceptance was reviewed at documentation commit `31390ff520d13ed0faf598b4151dba424e095aea`: [AC-01–AC-24 ledger](https://github.com/HiveMagnus/Embermend/blob/31390ff520d13ed0faf598b4151dba424e095aea/docs/ACCEPTANCE.md), [production scope and restore proof](https://github.com/HiveMagnus/Embermend/blob/31390ff520d13ed0faf598b4151dba424e095aea/docs/acceptance/2026-11-12-production-assessment.json), and [permissions and operations](https://github.com/HiveMagnus/Embermend/blob/31390ff520d13ed0faf598b4151dba424e095aea/docs/OPERATIONS.md). All three profiles completed after the signed upgrade; the Ubuntu baseline retains three unassessed checks. Initial production access is scoped assessment with mutation policies disabled.

Release update, 2026-12-11: [Hive 4.0.6](https://github.com/HiveMagnus/Hive/releases/tag/v4.0.6). In Hive 4, Embermend is an optional product of the Ops server. Embermend 0.9.0 lets an Ardent profile on a linked Agent server read Embermend through the Ops Magnus Agent listener with a scoped reader credential, and rebuilds the images on Node.js 26.15.0; it adds no migration. [Tagged release notes](https://github.com/HiveMagnus/Embermend/blob/v0.9.0/CHANGELOG.md).

Earlier release records for this guide are kept in the site repository's [embermend release records](https://github.com/HiveMagnus/HiveMagnus/blob/main/docs/release-records/embermend.md); what each Embermend release changed is in its [changelog](https://github.com/HiveMagnus/Embermend/blob/main/CHANGELOG.md).
