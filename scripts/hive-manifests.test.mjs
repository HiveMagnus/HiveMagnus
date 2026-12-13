import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { readSignedSuiteManifest } from "./lib/hive-manifests.mjs";

const bridge = "3.25.9";
const split = "4.0.0";
const opsPath = `releases/${split}.json`;
const agentsPath = `releases/agents/${split}.json`;
const image = (name, digit) => `ghcr.io/hivemagnus/${name}@sha256:${digit.repeat(64)}`;
const component = (name, digit, kind = "application") => ({ kind, version: "1.0.0", image: image(name, digit) });
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const agentPackage = { name: "@hivemagnus/magnus-agent", version: "4.6.0", integrity: "sha512-fixture" };

function fixture() {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const key = Buffer.from(publicKey.export({ type: "spki", format: "pem" }));
  const common = {
    version: split,
    controllerSHA256: "1".repeat(64),
    link: { protocol: 1, accepts: [1], toolImage: image("hive-registry", "2") },
    upgrade: { minSuiteFrom: bridge },
  };
  const ops = {
    ...structuredClone(common),
    kind: "ops",
    components: {
      ingress: component("hive-ingress", "3"),
      "hive-registry": component("hive-registry", "2"),
      hivexui: component("hivexui-ops", "4", "static-ui"),
      magnus: { ...component("magnus-server", "5"), agentPackage },
    },
  };
  const agents = {
    ...structuredClone(common),
    kind: "agents",
    agentPackage: { ...agentPackage },
    components: {
      ingress: component("hive-ingress", "3"),
      hivexui: component("hivexui-agents", "6", "static-ui"),
      chattermost: { ...component("chattermost", "7"), initialization: { image: image("chattermost-migrator", "8") } },
    },
  };
  const suite = {
    version: bridge,
    controllerSHA256: "9".repeat(64),
    components: { ...ops.components, hivexui: component("hivexui", "0", "static-ui") },
  };
  const files = new Map([["trust/publisher.pub", key]]);
  const resign = (path, data) => {
    const bytes = Buffer.from(`${JSON.stringify(data)}\n`);
    files.set(path, bytes);
    files.set(`${path}.sig`, sign(null, bytes, privateKey));
  };
  resign(opsPath, ops);
  resign(agentsPath, agents);
  resign(`releases/${bridge}.json`, suite);
  const read = path => {
    if (!files.has(path)) throw new Error(`Missing fixture file ${path}`);
    return files.get(path);
  };
  return { ops, agents, files, read, resign };
}

test("signed Suite 3 still records one manifest and one HiveXUI image", async () => {
  const { read } = fixture();
  const release = await readSignedSuiteManifest(bridge, read);
  assert.equal(release.manifestSHA256, hash(read(`releases/${bridge}.json`)));
  assert.equal(release.components.hivexui.digest, `sha256:${"0".repeat(64)}`);
  assert.equal(release.agentsManifestSHA256, undefined);
  assert.equal(release.components["hivexui-agents"], undefined);
});

test("signed Hive 4 records both digests, distinct UI editions and a split from the signed bridge", async () => {
  const { read, ops } = fixture();
  const currentRelease = await readSignedSuiteManifest(split, read);
  assert.equal(currentRelease.manifestSHA256, hash(read(opsPath)));
  assert.equal(currentRelease.agentsManifestSHA256, hash(read(agentsPath)));
  assert.equal(currentRelease.controllerSHA256, ops.controllerSHA256);
  assert.equal(currentRelease.components.hivexui.server, "both");
  assert.equal(currentRelease.components.chattermost.server, "agents");
  assert.deepEqual(Object.keys(currentRelease.components), ["chattermost", "hive-registry", "hivexui", "ingress", "magnus"]);
  assert.equal(currentRelease.components.hivexui.digest, `sha256:${"4".repeat(64)}`);
  assert.equal(currentRelease.components.hivexui.agentsDigest, `sha256:${"6".repeat(64)}`);
  assert.equal(currentRelease.components.chattermost.initializationDigest, `sha256:${"8".repeat(64)}`);
  assert.deepEqual(currentRelease.magnusAgent, agentPackage);
});

test("Hive 4 requires both authentic signatures", async () => {
  const missing = fixture();
  missing.files.delete(`${agentsPath}.sig`);
  await assert.rejects(readSignedSuiteManifest(split, missing.read), /Missing fixture file releases\/agents\/4\.0\.0\.json\.sig/);
  for (const path of [opsPath, agentsPath]) {
    const changed = fixture();
    changed.files.set(path, Buffer.concat([changed.files.get(path), Buffer.from(" ")]));
    await assert.rejects(readSignedSuiteManifest(split, changed.read), /signature .* does not verify/);
  }
});

test("matching signed link contracts must accept their own protocol", async () => {
  const { agents, ops, read, resign } = fixture();
  for (const manifest of [ops, agents]) manifest.link.accepts = [2];
  resign(opsPath, ops);
  resign(agentsPath, agents);
  await assert.rejects(readSignedSuiteManifest(split, read), /invalid link or upgrade contract/);
});

for (const [name, change, problem] of [
  ["version", agent => { agent.version = "4.0.1"; }, /names version 4\.0\.1/],
  ["role", agent => { agent.kind = "ops"; }, /unexpected installation kind/],
  ["controller", agent => { agent.controllerSHA256 = "a".repeat(64); }, /differs from Ops in controller, link or upgrade/],
  ["link", agent => { agent.link.accepts.push(2); }, /differs from Ops in controller, link or upgrade/],
  ["upgrade bridge", agent => { agent.upgrade.minSuiteFrom = "3.25.8"; }, /differs from Ops in controller, link or upgrade/],
  ["native agent", agent => { agent.agentPackage.version = "4.6.1"; }, /differs from Ops in native agent pins/],
  ["shared component", agent => { agent.components.ingress.image = image("hive-ingress", "d"); }, /shared component ingress differs/],
  ["edition digest", agent => { agent.components.hivexui.image = image("hivexui-agents", "4"); }, /expected distinct HiveXUI edition images/],
]) {
  test(`even a signed Agents manifest must agree on ${name}`, async () => {
    const { agents, read, resign } = fixture();
    change(agents);
    resign(agentsPath, agents);
    await assert.rejects(readSignedSuiteManifest(split, read), problem);
  });
}

test("4.0.11 and later require matching same-kind upgrade rules", async () => {
  const { read, resign, ops, agents } = fixture();
  const version = "4.0.11";
  const verify = () => readSignedSuiteManifest(version, read);
  const writePair = () => {
    resign("releases/4.0.11.json", { ...ops, version });
    resign("releases/agents/4.0.11.json", { ...agents, version });
  };
  writePair();
  await assert.rejects(verify(), /invalid link or upgrade contract/);
  ops.upgrade = { sameKindOnly: true };
  writePair();
  await assert.rejects(verify(), /differs from Ops/);
  agents.upgrade = { sameKindOnly: true };
  writePair();
  await verify();
  ops.upgrade.minSuiteFrom = bridge;
  writePair();
  await assert.rejects(verify(), /invalid link or upgrade contract/);
});
