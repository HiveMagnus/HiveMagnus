#!/usr/bin/env node
// Version checks (run `npm run build` first for the offline check).
//
//   node scripts/check-versions.mjs             offline: no stale suite version in current-state text
//   node scripts/check-versions.mjs --manifest  also compare data/versions.json with the signed
//                                               manifests of the current release on GitHub (Hive 4:
//                                               the Ops and the Agent server manifest)
//   node scripts/check-versions.mjs --latest    also fail when Hive has published a newer release
//
// The offline check reads the built Markdown and text docs. Outside a guide's "Source review"
// section (dated review records), every Hive release link (`hive/blob/vX`, `hive/releases/tag/vX`),
// every `--release X.Y.Z` and every "Hive X.Y.Z installs|pins|stages|keeps" must name the reviewed
// release in data/versions.json. Write version facts with the {{hm.*}} tokens to keep them current.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compareVersions, loadVersions, root } from "./lib/site-data.mjs";

const flags = new Set(process.argv.slice(2));
const data = loadVersions();
const failures = [];
const dist = join(root, "dist");
if (!existsSync(join(dist, "index.html"))) {
  console.error("dist/index.html is missing: run `npm run build` first.");
  process.exit(2);
}

const patterns = [
  /HiveMagnus\/Hive\/(?:blob|tree)\/v(\d+\.\d+\.\d+)\//g,
  /HiveMagnus\/Hive\/releases\/tag\/v(\d+\.\d+\.\d+)\b/g,
  /--release (\d+\.\d+\.\d+)\b/g,
  /\bHive (\d+\.\d+\.\d+),? (?:installs|pins|stages|keeps|still)\b/g,
];
const docs = ["index.md", "llms.txt", ...readdirSync(join(dist, "guides")).filter(name => name.endsWith(".md")).map(name => `guides/${name}`)];
for (const path of docs) {
  const lines = readFileSync(join(dist, path), "utf8").split("\n");
  for (const [index, line] of lines.entries()) {
    if (/^## Source review\b/.test(line)) break;
    for (const pattern of patterns) for (const match of line.matchAll(pattern)) {
      if (match[1] !== data.current) failures.push(`${path}:${index + 1}: names Hive ${match[1]} ("${match[0]}"); the reviewed release is ${data.current}`);
    }
  }
}

const github = async path => {
  const response = await fetch(`https://api.github.com${path}`, { headers: { accept: "application/vnd.github+json", "user-agent": "hivemagnus-site-version-check", ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } });
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${path}`);
  return response.json();
};
const raw = async path => {
  const response = await fetch(`https://raw.githubusercontent.com/HiveMagnus/Hive/v${data.current}/${path}`);
  if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${path} at v${data.current}`);
  return Buffer.from(await response.arrayBuffer());
};

if (flags.has("--manifest")) {
  const current = data.currentRelease;
  const key = await raw("trust/publisher.pub");
  const work = mkdtempSync(join(tmpdir(), "hive-manifest-"));
  // A Hive 4 release has a second signed manifest, for Agent servers.
  const fetchVerified = async path => {
    const [manifest, signature] = await Promise.all([raw(path), raw(`${path}.sig`)]);
    try {
      writeFileSync(join(work, "m.json"), manifest);
      writeFileSync(join(work, "m.sig"), signature);
      writeFileSync(join(work, "k.pub"), key);
      execFileSync("openssl", ["pkeyutl", "-verify", "-pubin", "-inkey", join(work, "k.pub"), "-rawin", "-in", join(work, "m.json"), "-sigfile", join(work, "m.sig")], { stdio: "pipe" });
    } catch (error) {
      failures.push(`the signature of ${path} at v${data.current} does not verify: ${error.stderr?.toString().trim() || error.message}`);
    }
    return manifest;
  };
  let manifest, agentsManifest = null;
  try {
    manifest = await fetchVerified(`releases/${data.current}.json`);
    if (current.agentsManifestSHA256) agentsManifest = await fetchVerified(`releases/agents/${data.current}.json`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  if (createHash("sha256").update(manifest).digest("hex") !== current.manifestSHA256) failures.push(`data/versions.json: manifest SHA-256 of ${data.current} differs from the published manifest`);
  const published = JSON.parse(manifest.toString("utf8"));
  if (published.controllerSHA256 !== current.controllerSHA256) failures.push(`data/versions.json: controllerSHA256 of ${data.current} differs from the manifest`);
  const agents = agentsManifest ? JSON.parse(agentsManifest.toString("utf8")) : null;
  if (agents && createHash("sha256").update(agentsManifest).digest("hex") !== current.agentsManifestSHA256) failures.push(`data/versions.json: Agent server manifest SHA-256 of ${data.current} differs from the published manifest`);
  if (agents && agents.controllerSHA256 !== current.controllerSHA256) failures.push(`data/versions.json: controllerSHA256 of ${data.current} differs from the Agent server manifest`);
  const digestOf = component => component.image.split("@")[1];
  for (const [name, recorded] of Object.entries(current.components)) {
    const ops = published.components[name], agent = agents?.components[name];
    const server = agents ? (ops && agent ? "both" : ops ? "ops" : agent ? "agents" : null) : undefined;
    if (!ops && !agent) failures.push(`data/versions.json: ${name} is not in the ${data.current} manifest`);
    else if (recorded.server !== server) failures.push(`data/versions.json: ${name} in ${data.current} is recorded on the wrong server`);
    else if (recorded.version !== (ops ?? agent).version || recorded.digest !== digestOf(ops ?? agent)) failures.push(`data/versions.json: ${name} in ${data.current} differs from the manifest`);
    else if (ops && agent && (agent.version !== recorded.version || digestOf(agent) !== (recorded.agentsDigest ?? recorded.digest))) failures.push(`data/versions.json: ${name} in ${data.current} differs from the Agent server manifest`);
  }
  for (const name of [...Object.keys(published.components), ...Object.keys(agents?.components ?? {})]) if (!current.components[name]) failures.push(`data/versions.json: ${data.current} is missing component ${name}`);
  const agentPackage = published.components.magnus?.agentPackage ?? agents?.agentPackage;
  if (agentPackage && (agentPackage.version !== current.magnusAgent?.version || agentPackage.integrity !== current.magnusAgent?.integrity)) failures.push(`data/versions.json: the Magnus host agent of ${data.current} differs from the manifest`);
}

if (flags.has("--latest")) {
  const latest = (await github("/repos/HiveMagnus/Hive/releases/latest")).tag_name.replace(/^v/, "");
  if (compareVersions(latest, data.current) > 0) failures.push(`Hive ${latest} is published, but the site is reviewed against ${data.current}: follow docs/agent-guides.md ("When a suite release ships") and run scripts/sync-versions.mjs`);
}

if (failures.length) {
  console.error(`Version check failed (${failures.length}):\n${failures.map(message => `- ${message}`).join("\n")}`);
  process.exit(1);
}
console.log(`Version check passed: the site is reviewed against Hive ${data.current}${flags.has("--manifest") ? ", which matches its signed manifest" : ""}${flags.has("--latest") ? " and is the latest published release" : ""}.`);
