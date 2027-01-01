# Embermend guide: earlier release records

These dated records were moved verbatim out of [`public/guides/embermend.md`](../../public/guides/embermend.md) so that the published guide keeps only its current release record. They describe the guide as it was on each date: "above" and "below" refer to that version of the guide, and the versions they name are not current. For current instructions read the [published guide](https://hivemagnus.com/guides/embermend.md); for what each release changed, read the Embermend [changelog](https://github.com/ChefTaco/Embermend/blob/main/CHANGELOG.md).

Release update, 2026-11-13: signed Hive `v3.7.0` pins Embermend 0.3.0, tag
[`v0.3.0`](https://github.com/ChefTaco/Embermend/releases/tag/v0.3.0), commit
`b9b522b7ac750cb3160a3abd9a0e15906e44adf2`, with Magnus 2.9.1, Oathweave 2.2.0
and HiveXUI 0.7.0. Per its changelog, 0.2.0 adds the event feed for the HiveXUI
inbox and 0.3.0 adds the suite audit export, its database migration and an
opt-in `emberpath` inference preset. The acceptance record below was not
reviewed again for this update.

Release update, 2026-11-14: signed Hive `v3.8.0` pins Embermend 0.3.1, tag
[`v0.3.1`](https://github.com/ChefTaco/Embermend/releases/tag/v0.3.1), commit
`be7e60b09a1f1db6a234c904d1a4875dba3e2259`, with Magnus 2.10.0, Oathweave 2.3.0
and HiveXUI 0.8.0. Per its changelog, 0.3.1 keeps a policy authorization's ID
in the suite audit export and skips a source file that is not UTF-8 in a
repository scan instead of failing the scan. It adds no migration. The
acceptance record below was not reviewed again for this update.

Release update, 2026-11-15: signed Hive `v3.9.3` pins Embermend 0.3.2, tag
[`v0.3.2`](https://github.com/ChefTaco/Embermend/releases/tag/v0.3.2), commit
`0aefa2b1c87a95b32864a63bf20a090fe2bf6e36`, with Magnus 3.0.3, Oathweave 2.3.0
and HiveXUI 0.9.1. Its `compatibility.json` still asks for Magnus 2.5.0 or newer
with Embermend protocol 1. Per its changelog, 0.3.2 moves to
`@hivemagnus/hive-common` 0.5.0, so the suite audit export also masks URL
credentials without a user or without a password and detail values under keys
containing `jwt`, `bearer` or `signature`. It adds no migration. The acceptance
record below was not reviewed again for this update.

Release update, 2026-11-20: signed Hive `v3.12.9`, commit
`353eb340634ae2fe8d63ae97360f701b9acb2a7b`, pins Embermend 0.3.4, tag
[`v0.3.4`](https://github.com/ChefTaco/Embermend/releases/tag/v0.3.4), commit
`24c17dcd7ae9f9a6d91b49b8b1721f3b219a8578`, with Magnus 3.1.5, Oathweave 2.3.2
and HiveXUI 0.10.3 (Hive 3.9.3 to 3.12.7 pinned 0.3.2; the unpublished Hive
3.12.8 pinned 0.3.3). Per its
[changelog](https://github.com/ChefTaco/Embermend/blob/v0.3.4/CHANGELOG.md),
0.3.3 redacts private-key blocks with a linear scan instead of a regular
expression that took quadratic time on text with many unmatched
`-----BEGIN …PRIVATE KEY-----` markers (CodeQL `js/polynomial-redos`), keeping
the same blocks and their line count, and 0.3.4 forces `effect` to 3.22.1
through an npm override, fixing CVE-2026-121707 in the container images, where
its only consumer is the Prisma CLI configuration loader used for migrations.
Its [README](https://github.com/ChefTaco/Embermend/blob/v0.3.4/README.md) still
asks for Magnus 2.5.0 or newer with its explicit Embermend bridge, and the
protocol stays 1. Neither adds a migration. The acceptance record below was not
reviewed again for this update.

Release update, 2026-11-27: signed Hive `v3.15.1`, commit
`ac79185031440e1b76f5c62d4c8d0f83f19b98b7`, pins Embermend 0.6.1 (API and
worker), tag [`v0.6.1`](https://github.com/ChefTaco/Embermend/releases/tag/v0.6.1),
commit `22dd9816aa8450b0ab0d254e19b9b99a43460f37`, with Magnus 3.4.1,
Oathweave 2.7.0 and HiveXUI 0.14.0, as signed Hive `v3.15.0`, commit
`4055623fc57b804a27237e5e493bd2985dcd3cd6`, first did with Oathweave 2.6.0 and
HiveXUI 0.13.0 (Hive 3.12.9 to 3.14.3 pinned 0.3.4). Per its
[changelog](https://github.com/ChefTaco/Embermend/blob/v0.6.1/CHANGELOG.md),
0.4.0 checks stored work against the current grants, 0.5.0 adds the
`list_paging` migration, the hot-reloaded grants file, cursor paging, the 503
for identity-provider outages and the readiness health check, 0.6.0 adds opt-in
Oathweave role authority with no migration, and 0.6.1 changes only npm
publication, so its Ardent plugin, contracts and integrations packages are the
first on npm (checked with `npm view`). The upgrade text above also follows
Hive's [UPGRADING](https://github.com/ChefTaco/hive/blob/v3.15.1/UPGRADING.md#suite-3150-product-security-round).
Its [README](https://github.com/ChefTaco/Embermend/blob/v0.6.1/README.md)
still asks for Magnus 2.5.0 or newer with its explicit Embermend bridge, the
release's compatibility record and contracts keep protocol 1, and Magnus
`v3.4.1` still serves Embermend protocol 1. The
[acceptance ledger](https://github.com/ChefTaco/Embermend/blob/v0.6.1/docs/ACCEPTANCE.md)
is unchanged at that tag since the documentation commit above and was not
reviewed again; production access stays scoped assessment with mutation
policies disabled. No installation command was run for this update.

Release update, 2026-11-29: signed Hive [`v3.17.0`](https://github.com/ChefTaco/hive/releases/tag/v3.17.0), commit
`cd10dc43faf74c032e5282a3fe41a6d4e7e754fb`, pins Embermend 0.7.0 (API and
worker), tag [`v0.7.0`](https://github.com/ChefTaco/Embermend/releases/tag/v0.7.0),
commit `f1fc4e0a0819410f30916b6ea13f9732ed7a1aaa`, with Magnus 3.7.0 (Hive 3.15.0
to 3.16.0 pinned 0.6.1, commit `22dd9816aa8450b0ab0d254e19b9b99a43460f37`).
3.17.0 is withdrawn (3.18.0 refuses it); signed Hive
[`v3.17.1`](https://github.com/ChefTaco/hive/releases/tag/v3.17.1) and
[`v3.18.0`](https://github.com/ChefTaco/hive/releases/tag/v3.18.0), commit
`4e653a6e4365c616f80c27dd261674638283b635`, pin the same Embermend, 3.18.0 with
Magnus 4.0.0, whose `embermendProtocol` stays 1. Per its
[changelog](https://github.com/ChefTaco/Embermend/blob/v0.7.0/CHANGELOG.md),
0.7.0 adds the operator-only `jobs:recover` permission, the Ardent tool
`embermend_job_reconcile` and `GET /api/v1/schedules`, writes
`execution.reconciled` only when an observation changes something, adds no
migration, and needs `jobs:recover` removed from grants and from stored work
before a rollback to 0.6.1 or earlier. The suite text follows Hive's
[UPGRADING](https://github.com/ChefTaco/hive/blob/v3.18.0/UPGRADING.md#embermend-jobsrecover-from-3170)
at `v3.18.0` ("Suite 3.17.0" and "Embermend `jobs:recover`"). Its
[README](https://github.com/ChefTaco/Embermend/blob/v0.7.0/README.md) still asks
for Magnus 2.5.0 or newer with its explicit Embermend bridge and no longer claims
which Embermend a Hive release pins. The
[acceptance ledger](https://github.com/ChefTaco/Embermend/blob/v0.7.0/docs/ACCEPTANCE.md)
is unchanged between `v0.6.1` and `v0.7.0` and was not reviewed again;
production access stays scoped assessment with mutation policies disabled. No
installation command was run for this update.

Release update, 2026-12-01: [Hive 3.21.0](https://github.com/ChefTaco/hive/releases/tag/v3.21.0) pins [Embermend 0.7.1](https://github.com/ChefTaco/Embermend/releases/tag/v0.7.1), commit `64cf2fce4020d4f7b4546e324e1a2f47ea7d179b`. The API, worker and scanner use rebuilt images that ship cross-spawn 7.1.2. No database migration or settings change is needed. See the [changelog](https://github.com/ChefTaco/Embermend/blob/v0.7.1/CHANGELOG.md). This documentation review ran no installation commands.

Release update, 2026-12-02: [Hive 3.21.3](https://github.com/ChefTaco/hive/releases/tag/v3.21.3) pins Embermend 0.7.2. The product image includes OpenSSL 4.0.4. This upgrade requires no data migration from 0.7.1. [Tagged changelog](https://github.com/ChefTaco/Embermend/blob/v0.7.2/CHANGELOG.md)

Release update, 2026-12-04: [Hive 3.25.0](https://github.com/HiveMagnus/Hive/releases/tag/v3.25.0). Finding detail can preview occurrences and page the remainder. Its paging index requires migration approval when Embermend is managed by the suite. Dispatch rechecks current authority. [Tagged release notes](https://github.com/HiveMagnus/Embermend/blob/v0.8.1/CHANGELOG.md).

Release update, 2026-12-11: [Hive 4.0.6](https://github.com/HiveMagnus/Hive/releases/tag/v4.0.6). In Hive 4, Embermend is an optional product of the Ops server. Embermend 0.9.0 lets an Ardent profile on a linked Agent server read Embermend through the Ops Magnus Agent listener with a scoped reader credential, and rebuilds the images on Node.js 26.15.0; it adds no migration. [Tagged release notes](https://github.com/HiveMagnus/Embermend/blob/v0.9.0/CHANGELOG.md).

Release update, 2026-12-23: [Hive 4.1.1](https://github.com/HiveMagnus/Hive/releases/tag/v4.1.1). Assessments now include deployments beyond the first 1,000 inventory entries and preserve a higher reported finding priority. Start with scoped assessment and keep mutation policies disabled until explicitly authorized.
