#!/usr/bin/env node
// Regenerate data/versions.json from the signed Hive release manifests.
//
//   node scripts/sync-versions.mjs --hive HIVE_CHECKOUT --magnus MAGNUS_CHECKOUT --current X.Y.Z
//
// For every tag from v3.0.0 up to --current, it reads releases/X.Y.Z.json, its detached signature and
// trust/publisher.pub at that tag, verifies the Ed25519 signature with OpenSSL, and records the
// pinned versions and image digests. A Hive 4 release has two signed manifests: releases/X.Y.Z.json
// for the Ops server and releases/agents/X.Y.Z.json for Agent servers. Both are verified and their
// components are recorded together, each with the server it runs on ("ops", "agents" or "both"). The Ardent version a release stages comes from the Magnus host
// agent's npm-shrinkwrap.json at the agent's tag. Publication dates come from the GitHub releases of
// HiveMagnus/Hive; a tag without a published release is recorded with "published": null.
// `--current` is the release the guides are reviewed against; never set it to an unpublished tag.
// Each release links its section of UPGRADING.md at the --current tag ("Suite X.Y.Z: ..." or, for
// older releases, "Suite X.Y: ..."). Hand-written notes, upgradeRules and pathRules are kept.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
const work = mkdtempSync(join(tmpdir(), "hive-manifests-"));
const releases = [];
try {
  const verified = (tag, path) => {
    const manifest = git(args.hive, "show", `${tag}:${path}`);
    writeFileSync(join(work, "manifest.json"), manifest);
    writeFileSync(join(work, "manifest.json.sig"), git(args.hive, "show", `${tag}:${path}.sig`));
    writeFileSync(join(work, "publisher.pub"), git(args.hive, "show", `${tag}:trust/publisher.pub`));
    execFileSync("openssl", ["pkeyutl", "-verify", "-pubin", "-inkey", join(work, "publisher.pub"), "-rawin", "-in", join(work, "manifest.json"), "-sigfile", join(work, "manifest.json.sig")], { stdio: "pipe" });
    return manifest;
  };
  const exists = (tag, path) => { try { execFileSync("git", ["-C", args.hive, "cat-file", "-e", `${tag}:${path}`], { stdio: "pipe" }); return true; } catch { return false; } };
  for (const version of tags) {
    const tag = `v${version}`;
    if (!exists(tag, `releases/${version}.json`)) continue;
    const manifest = verified(tag, `releases/${version}.json`);
    const data = JSON.parse(manifest.toString("utf8"));
    if (data.version !== version) throw new Error(`${tag}: manifest names version ${data.version}`);
    // Hive 4: the second signed manifest, for Agent servers.
    const agentsPath = `releases/agents/${version}.json`;
    const split = exists(tag, agentsPath);
    if (split !== (data.kind === "ops")) throw new Error(`${tag}: expected an Ops manifest with an Agent server manifest, or one manifest without a kind`);
    const agentsManifest = split ? verified(tag, agentsPath) : null;
    const agentsData = agentsManifest ? JSON.parse(agentsManifest.toString("utf8")) : null;
    if (agentsData && (agentsData.version !== version || agentsData.kind !== "agents")) throw new Error(`${tag}: ${agentsPath} is not the Agent server manifest of ${version}`);
    if (agentsData && agentsData.controllerSHA256 !== data.controllerSHA256) throw new Error(`${tag}: the two manifests name different controllers`);
    const entry = component => {
      const result = { kind: component.kind, version: component.version, digest: component.image.split("@")[1] };
      const init = component.initialization?.image?.split("@")[1];
      if (init && init !== result.digest) result.initializationDigest = init;
      return result;
    };
    const components = {};
    for (const [name, component] of Object.entries(data.components)) components[name] = { ...entry(component), ...(split ? { server: "ops" } : {}) };
    for (const [name, component] of Object.entries(agentsData?.components ?? {})) {
      const own = entry(component), shared = components[name];
      if (!shared) { components[name] = { ...own, server: "agents" }; continue; }
      if (shared.version !== own.version) throw new Error(`${tag}: ${name} differs between the Ops and Agent server manifests`);
      shared.server = "both";
      if (own.digest !== shared.digest) shared.agentsDigest = own.digest;
    }
    for (const name of Object.keys(components).sort()) { const value = components[name]; delete components[name]; components[name] = value; }
    const agent = data.components.magnus?.agentPackage ?? agentsData?.agentPackage;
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
      manifestSHA256: createHash("sha256").update(manifest).digest("hex"),
      ...(agentsManifest ? { agentsManifestSHA256: createHash("sha256").update(agentsManifest).digest("hex") } : {}),
      controllerSHA256: data.controllerSHA256,
      ...(agent ? { magnusAgent: { name: agent.name, version: agent.version, integrity: agent.integrity } } : {}),
      ardent,
      components,
    });
  }
} finally {
  rmSync(work, { recursive: true, force: true });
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
