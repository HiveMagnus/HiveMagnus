#!/usr/bin/env node
// Regenerate data/versions.json from the signed Hive release manifests.
//
//   node scripts/sync-versions.mjs --hive HIVE_CHECKOUT --magnus MAGNUS_CHECKOUT --current X.Y.Z
//
// For every tag from v3.0.0 up to --current, it reads releases/X.Y.Z.json, its detached signature and
// trust/publisher.pub at that tag, verifies the Ed25519 signature with Node.js, and records the
// pinned versions and image digests. A Hive 4 release has two signed manifests: releases/X.Y.Z.json
// for the Ops server and releases/agents/X.Y.Z.json for Agent servers. Both are verified and their
// components are recorded together, each with the server it runs on ("ops", "agents" or "both"). The Ardent version a release stages comes from the Magnus host
// agent's npm-shrinkwrap.json at the agent's tag. Publication dates come from the GitHub releases of
// HiveMagnus/Hive; a tag without a published release is recorded with "published": null.
// `--current` is the release the guides are reviewed against; never set it to an unpublished tag.
// Each release links its section of UPGRADING.md at the --current tag ("Suite X.Y.Z: ..." or, for
// older releases, "Suite X.Y: ..."). Hand-written notes, upgradeRules and pathRules are kept.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readSignedSuiteManifest } from "./lib/hive-manifests.mjs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { slug } from "./lib/markdown.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const output = join(root, "data", "versions.json");
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, index, all) => (arg.startsWith("--") ? [...pairs, [arg.slice(2), all[index + 1]]] : pairs), []));
for (const name of ["hive", "magnus", "current"]) if (!args[name]) {
  console.error("Usage: node scripts/sync-versions.mjs --hive HIVE_CHECKOUT --magnus MAGNUS_CHECKOUT --current X.Y.Z");
  process.exit(2);
}

const git = (dir, ...rest) => execFileSync("git", ["-C", dir, ...rest], { encoding: "buffer", maxBuffer: 64 << 20 });
const gitText = (dir, ...rest) => git(dir, ...rest).toString("utf8").trim();
const semver = version => version.split(".").map(Number);
const compare = (a, b) => { const x = semver(a), y = semver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

const current = args.current;
const tags = gitText(args.hive, "tag", "-l", "v[0-9]*").split("\n").filter(tag => /^v\d+\.\d+\.\d+$/.test(tag)).map(tag => tag.slice(1))
  .filter(version => compare(version, "3.0.0") >= 0 && compare(version, current) <= 0).sort(compare);
if (!tags.includes(current)) throw new Error(`Hive checkout has no tag v${current}; fetch its tags first.`);

const response = await fetch("https://api.github.com/repos/HiveMagnus/Hive/releases?per_page=100", { headers: { accept: "application/vnd.github+json", "user-agent": "hivemagnus-site-sync" } });
if (!response.ok) throw new Error(`GitHub API ${response.status} listing Hive releases`);
const published = new Map((await response.json()).filter(release => !release.draft && !release.prerelease).map(release => [release.tag_name, release.published_at.slice(0, 10)]));
if (!published.has(`v${current}`)) throw new Error(`v${current} is not a published Hive release.`);

// Release sections of UPGRADING.md at the current tag, by version ("3.14.3") or minor line ("3.6").
const upgradingSections = new Map();
for (const line of gitText(args.hive, "show", `v${current}:UPGRADING.md`).split("\n")) {
  const heading = line.match(/^## (Suite (\d+\.\d+(?:\.\d+)?):.*)$/);
  if (heading && !upgradingSections.has(heading[2])) upgradingSections.set(heading[2], slug(heading[1]));
}
const upgradingAnchor = version => upgradingSections.get(version) ?? upgradingSections.get(version.split(".").slice(0, 2).join(".")) ?? null;

const previous = existsSync(output) ? JSON.parse(readFileSync(output, "utf8")) : {};
const releases = [];
for (const version of tags) {
  const tag = `v${version}`;
  try {
    git(args.hive, "cat-file", "-e", `${tag}:releases/${version}.json`);
  } catch {
    continue;
  }
  const verified = await readSignedSuiteManifest(version, path => git(args.hive, "show", `${tag}:${path}`));
  const agent = verified.magnusAgent;
  let ardent = null;
  if (agent) {
    try {
      const lock = JSON.parse(gitText(args.magnus, "show", `v${agent.version}:packages/agent/npm-shrinkwrap.json`));
      ardent = lock.packages?.["node_modules/@hivemagnus/ardent"]?.version ?? null;
    } catch {
      ardent = null;
    }
  }
  releases.push({
    version,
    tag,
    commit: gitText(args.hive, "rev-list", "-n", "1", tag),
    published: published.get(tag) ?? null,
    upgrading: upgradingAnchor(version),
    manifestSHA256: verified.manifestSHA256,
    ...(verified.agentsManifestSHA256 ? { agentsManifestSHA256: verified.agentsManifestSHA256 } : {}),
    controllerSHA256: verified.controllerSHA256,
    ...(agent ? { magnusAgent: agent } : {}),
    ardent,
    components: verified.components,
  });
}

const result = {
  $comment: "Generated by scripts/sync-versions.mjs from the signed Hive release manifests. Edit only notes, upgradeRules and pathRules by hand.",
  current,
  releases: releases.reverse(),
  notes: previous.notes ?? {},
  upgradeRules: previous.upgradeRules ?? [],
  pathRules: previous.pathRules ?? [],
};
writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`);
console.log(`Wrote ${releases.length} verified releases (3.0.0 up to ${current}) to data/versions.json.`);
