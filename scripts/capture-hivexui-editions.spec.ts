// Captures the hivemagnus.com product screens from HiveXUI's Ops and Agents editions.
//
// Copy this file to e2e/site/capture.spec.ts in a HiveXUI checkout at the release tag, copy
// playwright.walkthrough.config.ts to playwright.site.config.ts with testDir 'e2e/site', then run
//   npx playwright test --config playwright.site.config.ts --project ops-dark --project agents-dark
// Pictures land in output/site-captures/ as 2880 x 1800 PNGs.
//
// It needs no backend. It serves HiveXUI's own mocked runtime (e2e/a11y/mock-runtime.ts, fictional
// example.com data) and adds the answers that runtime leaves out, all synthetic: example.com
// hosts, documentation addresses from 192.0.2.0/24 and 198.51.100.0/24, and made-up figures.
// Each added answer is checked against the schema HiveXUI validates it with, so a wrong shape
// fails here instead of rendering an error panel. Nothing here is evidence of a real fleet.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { z } from 'zod';
import { FIXED_NOW, installMocks } from '../a11y/mock-runtime';
import * as magnus from '../../contracts/magnus/browser';
import { topologyResponseSchema } from '../../src/modules/magnus/pages/fleet/fleet-map/schemas';
import * as hivemem from '../../contracts/hivemem.generated';
import { registryHealthSchema, registryProductSchema } from '../../contracts/hive-registry/browser';
import { recommendationSchema, findingSchema, occurrenceSchema } from '../../contracts/embermend.generated';
import { UpdateStatusSchema } from '../../src/modules/skills/api';

const NOW = FIXED_NOW.getTime();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const checked = <S extends z.ZodType>(schema: S, value: z.input<S>) => { schema.parse(value); return value; };

// ---------------------------------------------------------------- the synthetic fleet
const NODES = Array.from({ length: 14 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0');
  const east = i < 7;
  const status = i === 8 ? 'DEGRADED' : i === 12 ? 'OFFLINE' : 'ONLINE';
  return {
    id: `node-${n}`, name: `node-${n}`, hostname: `node-${n}.example.com`,
    ipAddress: east ? `192.0.2.${11 + i}` : `198.51.100.${14 + i}`, subnet: east ? '192.0.2.0/24' : '198.51.100.0/24',
    port: 4000, status, os: 'linux', arch: i % 4 === 3 ? 'arm64' : 'x64', tags: '[]', metadata: '{}', roleId: null,
    lastHeartbeatAt: status === 'OFFLINE' ? ago(95) : ago(1), createdAt: ago(60 * 24 * 30), updatedAt: ago(1),
    agent: { id: `ag-${n}`, nodeId: `node-${n}`, version: '4.6.0', status: status === 'OFFLINE' ? 'STOPPED' : 'RUNNING', pid: 4000 + i, startedAt: ago(60 * 24 * 3), lastCheckIn: ago(1), capabilities: '{}' },
    role: null, upgradeReadiness: null, health: null,
  };
});
const COMMANDS = [
  // Short commands: in HiveXUI 0.24.0 a long command overlaps its status badge in Recent commands.
  ['uptime', 'COMPLETED', 'node-03', 2], ['df -h', 'COMPLETED', 'node-07', 6], ['free -m', 'COMPLETED', 'node-02', 11],
  ['uname -r', 'RUNNING', 'node-11', 1], ['lsblk', 'COMPLETED', 'node-05', 19], ['who', 'FAILED', 'node-13', 33],
] as const;
const STATS = checked(magnus.statsOverviewResponseSchema, { success: true, data: {
  nodes: { total: 14, online: 12, offline: 1, degraded: 1, provisioning: 0 },
  commands: { total: 64, running: 1, pending: 0 },
  cron: { total: 9, active: 7 },
  health: { avgCpuPercent: 31.4, avgMemoryPercent: 47.8, reportingNodes: 13 },
  codex: { status: 'ready', generatedAt: ago(4), refreshedAt: ago(4), ageMs: 240_000, scanIntervalMs: 900_000, scanInProgress: false, managedNodes: 0, installations: 0, authenticatedWithChatgptOauth: 0, updatesAvailable: 0, needsLogin: 0, currentRelease: null, nodes: [] },
  recentCommands: COMMANDS.map(([command, status, node, minutes], i) => ({ id: `cmd-${i + 1}`, command, status, createdAt: ago(minutes), node: { name: `${node}.example.com` } })),
  recentAudit: [
    ['command.dispatch', 'command', 'cmd-1', 2], ['cron.update', 'cron', 'cron-backup', 14], ['node.label', 'node', 'node-09', 27],
    ['skill.approve', 'skill', 'log-digest', 48], ['command.dispatch', 'command', 'cmd-5', 19], ['rollout.complete', 'rollout', 'agent-4.6.0', 95],
  ].map(([action, targetType, targetId, minutes], i) => ({ id: `audit-${i}`, action: String(action), timestamp: ago(Number(minutes)), targetType: String(targetType), targetId: String(targetId) })),
} });
const INSIGHTS = checked(magnus.aiInsightsResponseSchema, { success: true, data: { generatedAt: ago(3), insights: [
  { title: 'node-09 is running hot', body: 'Memory has stayed above 85% for two hours on node-09.example.com.', severity: 'warning', category: 'capacity', nodeId: 'node-09' },
  { title: 'node-13 stopped reporting', body: 'No heartbeat from node-13.example.com for 95 minutes.', severity: 'critical', category: 'availability', nodeId: 'node-13' },
  { title: 'Agents are current', body: 'Every reporting node runs Magnus agent 4.6.0.', severity: 'success', category: 'versions' },
] } });
const ip = (node: (typeof NODES)[number]) => node.ipAddress;
const TOPOLOGY = checked(topologyResponseSchema, { success: true, data: {
  scannedAt: ago(2),
  nodes: NODES.map((node, i) => ({ id: node.id, name: node.name, hostname: node.hostname, ip: ip(node), port: 4000, status: node.status, subnet: node.subnet,
    reachable: node.status !== 'OFFLINE', latencyMs: node.status === 'OFFLINE' ? null : 3 + ((i * 7) % 19) })),
  edges: NODES.slice(1).map((node, i) => {
    const gateway = node.subnet === NODES[0]!.subnet ? NODES[0]! : NODES[7]!;
    return node.id === gateway.id ? { from: NODES[0]!.id, to: node.id, latencyMs: 18, type: 'cross-subnet' as const }
      : { from: gateway.id, to: node.id, latencyMs: node.status === 'OFFLINE' ? null : 2 + (i % 5), type: 'same-subnet' as const };
  }),
  subnets: ['192.0.2.0/24', '198.51.100.0/24'].map((cidr, i) => {
    const members = NODES.filter((node) => node.subnet === cidr).map((node) => node.id);
    return { cidr, nodeCount: members.length, nodes: members, isGateway: i === 0 };
  }),
} });
const DEPENDENCIES = checked(magnus.dependencyHealthResponseSchema, { success: true, data: { status: 'healthy', generatedAt: ago(1), checks: [
  { name: 'postgres', status: 'pass', message: 'Connected', latencyMs: 3 },
  { name: 'redis', status: 'pass', message: 'Connected', latencyMs: 1 },
  { name: 'filesystem', status: 'pass', message: 'Data directory writable', latencyMs: 2 },
  { name: 'hermes-inventory', status: 'pass', message: 'Inventory current', latencyMs: 12 },
  { name: 'command-queue', status: 'pass', message: '1 running, 0 queued', latencyMs: 4 },
  { name: 'rate-limiter', status: 'pass', message: 'Enabled' },
  { name: 'retention-policy', status: 'pass', message: 'Enforced daily' },
] } });
const RUNNING = checked(magnus.commandsListResponseSchema, { success: true, meta: { count: 0, hours: 24, pageSize: 50 }, data: [] });

// ---------------------------------------------------------------- HiveMem
const WS = 'ardent-agents';
const AGENTS = [['ardent-lead', 'Lead'], ['ardent-research', 'Research'], ['ardent-ops', 'Operations']] as const;
const memory = (i: number, agent: string, type: 'episodic' | 'semantic' | 'procedural', content: string, tags: string[]) => ({
  agent_id: agent, confidence: 0.7 + (i % 3) / 10, confidence_provenance: [], content, corroborated_by: [], created_at: ago(i * 47), deleted_at: null,
  effective_confidence: null, endorsed_by: [], endorsements: i % 4, expires_at: null, id: `mem-${String(i).padStart(3, '0')}`, importance: 0.4 + (i % 5) / 10, metadata: {},
  observed_at: null, opposed_by: [], redaction_policy: 'none' as const, relationships: [], retention_class: 'standard', sanitization_warnings: null,
  scope: i % 3 === 0 ? 'private' as const : 'shared' as const, sensitivity: 'internal' as const, session_id: `ses-${(i % 4) + 1}`, source: 'conversation' as const,
  superseded_at: null, superseded_by: null, supersedes: null, tags, type, updated_at: ago(i * 47), valid_from: null, valid_to: null, workspace_id: WS,
});
const MEMORIES = [
  memory(1, 'ardent-lead', 'semantic', 'The archive project wants short summaries with a citation for every claim.', ['style']),
  memory(2, 'ardent-ops', 'procedural', 'Drain a node in Magnus before restarting its agent profiles.', ['runbook']),
  memory(3, 'ardent-research', 'episodic', 'Compared three tide-table sources; the harbour authority feed was the most complete.', ['research']),
  memory(4, 'ardent-lead', 'semantic', 'Release notes go out on Thursdays after the review meeting.', ['schedule']),
  memory(5, 'ardent-ops', 'episodic', 'node-09 ran out of memory during the nightly index rebuild.', ['incident']),
  memory(6, 'ardent-research', 'semantic', 'Use the 2025 census tables, not the 2020 estimates, for population figures.', ['sources']),
  memory(7, 'ardent-lead', 'procedural', 'Ask the reviewer before publishing a chapter with open questions.', ['review']),
  memory(8, 'ardent-ops', 'semantic', 'Backups finish by 02:40; schedule heavy jobs after that.', ['schedule']),
  memory(9, 'ardent-research', 'episodic', 'Drafted the market scan outline with four sections.', ['drafts']),
  memory(10, 'ardent-lead', 'semantic', 'The team prefers metric units in every report.', ['style']),
];
const QUEUE = checked(hivemem.MemoryQueueStatusSchema, {
  dead_letter_count: 0, failed_count: 0, in_progress_count: 1, pending_count: 2, total: 3, limit: 8, offset: 0,
  jobs: [
    ['summary', 'in_progress', 1], ['consolidation', 'pending', 3], ['embedding_reconcile', 'pending', 4],
  ].map(([task, status, minutes], i) => ({ created_at: ago(Number(minutes)), error: null, finished_at: null, id: `job-${i + 1}`, not_before: null, owner_agent_id: AGENTS[i]![0],
    peer_id: null, priority: 5, retry_count: 0, session_id: `ses-${i + 1}`, started_at: status === 'in_progress' ? ago(1) : null, status: status as 'pending', task_type: task as 'summary', work_unit_key: `wu-${i + 1}`, workspace_id: WS })),
  worker: { enabled: true, error: null, heartbeat: ago(0), last_success: ago(2), managed: true, oldest_pending_seconds: 240, pending_jobs: 2, ready: true, recovered_on_startup: 0, running: true, state: 'running' },
});
const HIVEMEM: Array<[RegExp, unknown]> = [
  [/^\/api\/memory\/stats$/, checked(hivemem.MemoryStatsSchema, { agents: 3, conclusions: 41, episodes: 186, memories: 1284, messages: 5310, queue_jobs: 3, sessions: 72, webhook_deliveries: 0, webhooks: 0, workspaces: 4 })],
  [/^\/api\/memory\/queue\/status\?limit=\d+$/, QUEUE],
  [/^\/api\/memory\/memories\/browse\?limit=12&workspace_id=\*$/, checked(hivemem.MemoryBrowseResponseSchema, { limit: 12, memories: MEMORIES, results: MEMORIES, next_cursor: null, offset: 0, total: 1284 })],
  [/^\/api\/memory\/sessions\?limit=8&workspace_id=\*$/, ['Archive chapter review', 'Fleet maintenance', 'Tide table research', 'Market scan outline'].map((title, i) =>
    checked(hivemem.SessionSchema, { created_at: ago(60 * (i + 1) * 5), deleted_at: null, metadata: {}, owner_agent_id: AGENTS[i % 3]![0], scope: 'shared', session_id: `ses-${i + 1}`, title, updated_at: ago(30 * (i + 1)), workspace_id: WS }))],
  [/^\/api\/memory\/agents$/, AGENTS.map(([agent, name], i) => checked(hivemem.MemoryAgentSchema, { active: true, agent_id: agent, created_at: ago(60 * 24 * 20), description: `${name} agent profile`, display_name: name, memory_counts: { semantic: 210 - i * 40, episodic: 160 - i * 30, procedural: 48 - i * 9 }, updated_at: ago(5) }))],
  [/^\/api\/memory\/graph\/entities\?limit=12&workspace_id=\*$/, ['Sunken Archive', 'Market scan', 'node-09', 'Harbour authority', 'Release notes', 'Census 2025'].map((label, i) =>
    checked(hivemem.GraphNodeSchema, { id: `ent-${i + 1}`, label, metadata: {}, record_type: 'entity', type: ['project', 'project', 'host', 'organization', 'document', 'dataset'][i]! }))],
  [/^\/api\/memory\/webhooks$/, []],
];

// ---------------------------------------------------------------- Emberpath traces
const provider = (id: string, slug: string, name: string, kind: string) => ({ id, slug, name, kind });
const PROVIDERS = [provider('prv_a', 'router-a', 'Router A', 'OPENAI_GENERIC'), provider('prv_b', 'router-b', 'Router B', 'OLLAMA'), provider('prv_c', 'router-c', 'Router C', 'ANTHROPIC')];
const TRACE_ROWS: Array<[string, number, string, number, number]> = [
  ['default', 0, 'model-large', 200, 2], ['local', 1, 'local-7b', 200, 4], ['default', 0, 'model-large', 200, 9], ['default', 2, 'model-chat', 200, 15],
  ['local', 1, 'local-7b', 200, 21], ['default', 0, 'model-small', 200, 26], ['default', 2, 'model-chat', 429, 34], ['default', 0, 'model-large', 200, 34],
  ['local', 1, 'local-7b', 200, 48], ['default', 0, 'model-large', 502, 63], ['default', 0, 'model-large', 200, 63], ['local', 1, 'local-7b', 200, 75],
];
const TRACES = TRACE_ROWS.map(([route, p, model, status, minutes], i) => ({
  id: `tr_${i + 1}`, requestId: `req_${i + 1}`, method: 'POST', path: '/v1/chat/completions', endpointKind: 'v1.chat.completions', routeKey: route, statusCode: status,
  outcome: status === 200 ? 'success' : 'failure', estimatedUsage: false, providerId: PROVIDERS[p]!.id, providerKind: PROVIDERS[p]!.kind, providerModel: model, clientApiKeyId: 'ck_1',
  decisionJson: '{}', requestHeadersJson: null, responseHeadersJson: null, requestMetaJson: null, responseMetaJson: null,
  usageJson: JSON.stringify({ prompt_tokens: 400 + i * 37, completion_tokens: 120 + i * 11 }), retentionJson: null, requestBodyPath: null, responseBodyPath: null, reasoningBodyPath: null,
  startedAt: ago(minutes), endedAt: ago(minutes), durationMs: 380 + ((i * 263) % 1900), createdAt: ago(minutes), provider: PROVIDERS[p], clientApiKey: null,
}));

// ---------------------------------------------------------------- HiveSkills catalogue
const SKILLS = [
  ['summarize', 'Summarize', 'Condense long documents into cited summaries.'],
  ['translate', 'Translate', 'Translate text between languages.'],
  ['log-digest', 'Log digest', 'Group repeated log lines and report what changed since yesterday.'],
  ['release-notes', 'Release notes', 'Draft release notes from merged changes and their linked issues.'],
  ['tide-tables', 'Tide tables', 'Read published tide tables and answer questions about them.'],
  ['citation-check', 'Citation check', 'Check that every claim in a draft has a source.'],
].map(([slug, name, description], i) => ({ slug, name, description, homepage: null, enabled: i !== 4, createdAt: ago(60 * 24 * (30 - i)), updatedAt: ago(60 * (i + 2)) }));

// ---------------------------------------------------------------- Embermend (the 2026-11-12 capture's recommendation)
const scope = { installationId: 'example-suite', applicationIds: ['example-api'], targetIds: ['node-01.example.com'] };
const hash = 'a'.repeat(64);
const observedAt = ago(60 * 4);
const finding = { id: 'example-finding', scope, kind: 'hardening', identity: hash, component: 'example-api', weakness: 'configuration-permissions', title: 'Limit configuration access', severity: 'medium', confidence: 1, validity: 'validated', rationale: 'Managed inventory observed broader file access than the reviewed profile permits.', evidenceIds: ['example-evidence'], classifications: [], priority: 40 };
const RECOMMENDATION = checked(recommendationSchema, { plan: { id: 'example-plan', revision: 3, scope, campaignId: 'example-campaign', objective: 'Protect application configuration', findingIds: [finding.id], evidenceIds: ['example-evidence'], actions: [{ id: 'example-action', version: 'file-mode.v1', class: 'host-change', targetId: scope.targetIds[0]!, targetKind: 'host', requiredCapabilities: ['embermend:file-mode.v1'], parameters: { resourceId: 'application-configuration', mode: '0600', beforeDigest: hash }, preconditions: { environment: 'example' }, dependsOn: [], verificationIds: ['example-verification'], recovery: 'Separately authorized restoration of the original permissions', expectedRevision: null, patchDigest: null, disruption: 'none' }], explanation: 'Restrict the application configuration to its owner. After the change, independently verify effective permissions and confirm the application can still read its configuration.', impact: 'No planned restart. Consumer access requires a separate health check.', uncertainty: ['Deployment exposure remains unknown until assessed.'], notBefore: observedAt, expiresAt: '2099-01-01T00:00:00Z', stopConditions: ['failed-verification'], maxUnavailable: 1, canaryTargetId: scope.targetIds[0]! }, digest: hash, status: 'explained', publications: [{ id: 'example-publication', planId: 'example-plan', revision: 3, digest: hash, surface: 'hivexui', explanation: 'Synthetic published recommendation', publishedAt: observedAt }], executions: [], campaign: { id: 'example-campaign', installationId: scope.installationId, paused: false, generation: 1, createdAt: observedAt } } as never);
findingSchema.parse(finding);
const occurrence = { id: 'example-occurrence', findingId: finding.id, subjectId: scope.targetIds[0], branch: null, revision: null, artifactDigest: null, sourceState: 'not-applicable', runtimeState: 'unknown', coverage: { status: 'partial', requested: ['configuration', 'deployment exposure'], examined: ['configuration'], excluded: [{ path: 'deployment exposure', reason: 'Not yet assessed' }], failures: [], mode: 'full', observedAt }, evidenceIds: ['example-evidence'], recurrenceOf: null };
occurrenceSchema.parse(occurrence);

// ---------------------------------------------------------------- the installation
const NAMES: Record<string, string> = { oathweave: 'Oathweave', magnus: 'Magnus', cindertrace: 'Cindertrace', embermend: 'Embermend', ardentstudio: 'Ardent Project Studio',
  emberpath: 'Emberpath', hivemem: 'HiveMem', hiveskills: 'HiveSkills', chattermost: 'ChatterMost' };
const product = (id: string) => ({ id, displayName: NAMES[id], description: `${NAMES[id]} in the example installation.`,
  links: { repository: null, documentation: null, license: null, licenseSpdx: null }, consoleSection: id, required: false, installed: true, dependencies: [] });
const READY: Array<[RegExp, unknown]> = [
  [/^\/api\/registry\/health\/ready$/, checked(registryHealthSchema, { status: 'ready', readOnly: false })],
  [/^\/api\/(iam|memory|security|magnus)\/health\/ready$/, { status: 'ok' }],
  [/^\/api\/emberpath\/health\/ready$/, { status: 'ok' }],
  [/^\/api\/skills\/healthz$/, { status: 'ok' }],
  [/^\/api\/chat\/api\/v4\/system\/ping$/, { status: 'OK' }],
  [/^\/api\/embermend\/api\/v1\/readiness$/, { status: 'ready', serviceAvailable: true, assessmentReady: true, managedDispatch: false, eligibleTargets: 13, blockers: [], capabilities: null }],
  [/^\/api\/registry\/v1\/products\/hive-registry$/, checked(registryProductSchema, {
    ...product('hive-registry'), displayName: 'Hive Registry', description: 'Installation directory and inventory.',
    consoleSection: null, required: true, capabilities: {},
  })],
  [/^\/api\/registry\/v1\/installation$/, { schema: 1, id: 'example-lab', products: ['hive-registry', ...Object.keys(NAMES)] }],
  [/^\/api\/registry\/v1\/products\?installed=true$/, { schema: 1, products: Object.keys(NAMES).map(product) }],
];

// Every node holds an active per-node key and no captured skill waits, so the fleet pages show the fleet.
const CREDENTIALS = checked(magnus.nodeCredentialFleetSummaryResponseSchema, { success: true, data: {
  mode: 'enforce', serverKey: { keyId: 'e'.repeat(64), keyFingerprint: 'eeeeeeeeeeeeeeee' }, legacyUpgrade: { open: false, until: ago(60 * 24 * 10) },
  nodes: { total: 14, active: 14, none: 0, revoked: 0, evidenceSigning: 14 }, pendingBindings: 0,
  legacyUse: { windowHours: 24, nodes: 0, request: 0, evidence: 0, outbound: 0, lastUsedAt: null, unattributedSinceStart: 0 },
  enforceReady: true, blockers: [], generatedAt: ago(1),
} });

// The live event stream: a connected stream that stays open and sends nothing, served in the page,
// because a fulfilled route always ends its body and the band would show a reconnect.
function openEventStream() {
  const original = window.fetch;
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.includes('/api/magnus/events/stream')) return original(input, init);
    const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('event: connected\ndata: {}\n\n')); } });
    return Promise.resolve(new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
  };
}

async function addAnswers(page: Page) {
  await page.addInitScript(openEventStream);
  const answers: Array<[string, RegExp, unknown]> = [
    ['GET', /^\/api\/magnus\/node-credentials\/summary$/, CREDENTIALS],
    ['GET', /^\/api\/magnus\/hermes-registry\/held-captures$/, checked(magnus.heldCapturesResponseSchema, { success: true, data: { total: 0, captures: [] } })],
    ...READY.map(([pattern, body]) => ['GET', pattern, body] as [string, RegExp, unknown]),
    ['GET', /^\/api\/magnus\/stats\/overview$/, STATS],
    ['GET', /^\/api\/magnus\/assistant\/insights$/, INSIGHTS],
    ['GET', /^\/api\/magnus\/assistant\/insights\/pins$/, { success: true, data: { pins: [] } }],
    ['GET', /^\/api\/magnus\/topology$/, TOPOLOGY],
    ['GET', /^\/api\/magnus\/ops\/dependency-health$/, DEPENDENCIES],
    ['GET', /^\/api\/magnus\/commands\?status=RUNNING&pageSize=\d+$/, RUNNING],
    ['GET', /^\/api\/magnus\/nodes\?page=1&pageSize=\d+$/, { success: true, data: NODES, meta: { total: NODES.length, page: 1, pageSize: 100, hasMore: false } }],
    ...HIVEMEM.map(([pattern, body]) => ['GET', pattern, body] as [string, RegExp, unknown]),
    ['GET', /^\/api\/emberpath\/traces(\?.*)?$/, { data: TRACES, nextCursor: null }],
    ['GET', /^\/api\/skills\/(v1|admin)\/skills$/, SKILLS],
    ['GET', /^\/api\/skills\/admin\/updates$/, checked(UpdateStatusSchema, { enabled: true, installed: '1.14.0', checkedAt: ago(30) })],
    ['GET', /^\/api\/chat\/api\/v4\/teams\/[^/]+\/channels\?.*$/, []],
    ['GET', /^\/api\/chat\/api\/v4\/channels\/[^/]+\/agent-policy$/, {}],
    ['POST', /^\/api\/chat\/api\/v4\/posts\/ids\/reactions$/, {}],
    ['GET', /^\/api\/embermend\/api\/v1\/recommendations$/, [RECOMMENDATION]],
    ['GET', /^\/api\/embermend\/api\/v1\/findings\?occurrences=page$/, [{ finding, occurrences: [occurrence], nextOccurrenceCursor: null }]],
  ];
  // Registered after installMocks, so these are asked first; anything else falls through to it.
  await page.route(/\/api\//, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const target = url.pathname + url.search;
    for (const [method, pattern, body] of answers)
      if (method === request.method() && pattern.test(target)) return route.fulfill({ json: body });
    // There is no backend: anything not answered here goes to HiveXUI's mocks, which answer 404.
    return route.fallback();
  });
}

type Shot = { name: string; url: string; wait?: number; act?: (page: Page) => Promise<void> };
const SHOTS: Record<string, Shot[]> = {
  ops: [
    { name: 'hive-overview', url: '/?page=hive' },
    { name: 'fleet-overview', url: '/fleet', wait: 3000, act: async (page) => {
      // The CPU and memory trend draws from samples 15 s apart: move the frozen clock with each poll.
      for (let step = 1; step <= 3; step++) {
        await page.clock.setFixedTime(new Date(NOW + step * 15_000));
        await page.waitForTimeout(15_500);
      }
    } },
    { name: 'fleet-map', url: '/fleet/fleet-map', wait: 4000 },
    { name: 'fleet-mission', url: '/fleet/mission-control' },
    { name: 'identity', url: '/?page=iam-users', act: async (page) => {
      // The directory, below the create and update forms.
      const heading = page.getByRole('heading', { name: 'Users', exact: true }).last();
      // Bring the panel heading to the top, with its eyebrow line above it.
      await heading.evaluate((element) => { element.scrollIntoView({ block: 'start' }); document.scrollingElement?.scrollBy(0, -80); [...document.querySelectorAll('main, [class*="scroll"]')].forEach((box) => box.scrollBy(0, -80)); }, undefined, { timeout: 10_000 });
      await page.waitForTimeout(600);
    } },
    { name: 'embermend-recommendations', url: '/?page=embermend' },
    { name: 'cindertrace-overview', url: '/?page=security' },
    { name: 'cindertrace-case', url: '/?page=security', act: async (page) => {
      await page.getByText('Repeated sign-in failures').first().click();
      await page.waitForTimeout(2000);
    } },
    { name: 'palette', url: '/?page=hive', act: async (page) => {
      await page.keyboard.press('Control+k');
      await page.waitForTimeout(1200);
    } },
  ],
  agents: [
    { name: 'models', url: '/?page=traces' },
    { name: 'memories', url: '/?page=memories' },
    { name: 'skills', url: '/?page=skills' },
    { name: 'chat', url: '/?page=chat' },
  ],
};

test.use({ deviceScaleFactor: 2 });
test('site captures', async ({ page }, info) => {
  const edition = info.project.name.split('-')[0]!;
  const directory = join('output', 'site-captures');
  mkdirSync(directory, { recursive: true });
  await page.clock.setFixedTime(FIXED_NOW);
  const unmocked: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await installMocks(page, unmocked);
  await addAnswers(page);
  for (const shot of SHOTS[edition]!) {
    unmocked.length = 0;
    await page.clock.setFixedTime(FIXED_NOW);
    await page.goto(shot.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(shot.wait ?? 2500);
    await shot.act?.(page);
    expect(unmocked, shot.name + ' unanswered requests').toEqual([]);
    await page.screenshot({ path: join(directory, `${shot.name}.png`), animations: 'disabled' });
    console.log(`${shot.name}: ${[...new Set(unmocked)].join(', ') || 'all answered'}`);
  }
  expect(errors, 'page errors').toEqual([]);
});
