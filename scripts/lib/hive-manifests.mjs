// Read the signed files at one Hive tag and normalize the pins shared by sync and check.
import { createHash, createPublicKey, verify } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { compareVersions } from "./site-data.mjs";

export const isSuiteVersion = version => /^[34]\.\d+\.\d+$/.test(version);
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const imageDigest = image => typeof image === "string" && image.match(/^[^@]+@(sha256:[a-f0-9]{64})$/)?.[1];
const withoutImage = ({ image, ...definition }) => definition;
const isProtocol = value => Number.isInteger(value) && value >= 1 && value <= 65535;

export async function readSignedSuiteManifest(version, read) {
  if (!isSuiteVersion(version)) throw new Error(`Unsupported Hive release version ${version}`);
  const tag = `v${version}`;
  const split = version.startsWith("4.");
  const opsPath = `releases/${version}.json`;
  const agentsPath = `releases/agents/${version}.json`;
  const key = createPublicKey(await read("trust/publisher.pub"));
  if (key.asymmetricKeyType !== "ed25519") throw new Error(`${tag}: the publisher key must be Ed25519`);

  async function readManifest(path, kind) {
    const [bytes, signature] = await Promise.all([read(path), read(`${path}.sig`)]);
    if (!verify(null, bytes, key, signature)) throw new Error(`${tag}: the signature of ${path} does not verify`);
    const manifest = JSON.parse(bytes.toString("utf8"));
    if (manifest.version !== version) throw new Error(`${tag}: ${path} names version ${manifest.version}`);
    if (manifest.kind !== kind) throw new Error(`${tag}: ${path} has an unexpected installation kind`);
    return { manifest, sha256: hash(bytes) };
  }

  const ops = await readManifest(opsPath, split ? "ops" : undefined);
  const manifest = ops.manifest;
  if (typeof manifest.controllerSHA256 !== "string" || !/^[a-f0-9]{64}$/.test(manifest.controllerSHA256)) {
    throw new Error(`${tag}: missing controller SHA-256`);
  }

  const agent = manifest.components.magnus?.agentPackage;
  const facts = {
    version,
    manifestSHA256: ops.sha256,
    controllerSHA256: manifest.controllerSHA256,
    ...(agent ? { magnusAgent: { name: agent.name, version: agent.version, integrity: agent.integrity } } : {}),
  };
  const combined = new Map(Object.entries(manifest.components));
  let agentComponents;
  if (split) {
    const agents = await readManifest(agentsPath, "agents");
    const other = agents.manifest;
    agentComponents = other.components;
    const { link, upgrade } = manifest;
    if (!isProtocol(link?.protocol) || !Array.isArray(link.accepts) || !link.accepts.length ||
        new Set(link.accepts).size !== link.accepts.length || !link.accepts.every(isProtocol) || !link.accepts.includes(link.protocol) ||
        !imageDigest(link.toolImage) || link.toolImage !== manifest.components["hive-registry"]?.image ||
        (compareVersions(version, "4.0.10") > 0
          ? !isDeepStrictEqual(upgrade, { sameKindOnly: true })
          : typeof upgrade?.minSuiteFrom !== "string" || !/^\d+\.\d+\.\d+$/.test(upgrade.minSuiteFrom) ||
            compareVersions(upgrade.minSuiteFrom, version) >= 0)) {
      throw new Error(`${tag}: the Ops manifest has an invalid link or upgrade contract`);
    }
    if (other.controllerSHA256 !== manifest.controllerSHA256 ||
        !isDeepStrictEqual(other.link, link) || !isDeepStrictEqual(other.upgrade, upgrade)) {
      throw new Error(`${tag}: the Agents manifest differs from Ops in controller, link or upgrade`);
    }
    if (!isDeepStrictEqual(other.agentPackage ?? null, agent ?? null) ||
        !isDeepStrictEqual(other.reviewedExtensions ?? null, manifest.components.magnus?.reviewedExtensions ?? null)) {
      throw new Error(`${tag}: the Agents manifest differs from Ops in native agent pins`);
    }
    const opsUI = manifest.components.hivexui;
    const agentsUI = other.components.hivexui;
    if (combined.has("hivexui-agents") || Object.hasOwn(other.components, "hivexui-agents") ||
        !opsUI?.image?.startsWith("ghcr.io/hivemagnus/hivexui-ops@") ||
        !agentsUI?.image?.startsWith("ghcr.io/hivemagnus/hivexui-agents@") ||
        imageDigest(opsUI.image) === imageDigest(agentsUI.image) ||
        !isDeepStrictEqual(withoutImage(opsUI), withoutImage(agentsUI))) {
      throw new Error(`${tag}: expected distinct HiveXUI edition images with matching component definitions`);
    }
    for (const [name, component] of Object.entries(other.components)) {
      if (name === "hivexui") continue;
      if (!combined.has(name)) combined.set(name, component);
      else if (!isDeepStrictEqual(combined.get(name), component)) {
        throw new Error(`${tag}: shared component ${name} differs between Ops and Agents`);
      }
    }
    Object.assign(facts, { agentsManifestSHA256: agents.sha256 });
  }
  const components = {};
  for (const [name, component] of [...combined].sort(([a], [b]) => a.localeCompare(b))) {
    const digest = imageDigest(component.image);
    const init = imageDigest(component.initialization?.image);
    if (!digest || (component.initialization?.image && !init)) throw new Error(`${tag}: ${name} has an unpinned image`);
    components[name] = { kind: component.kind, version: component.version, digest };
    if (init && init !== digest) components[name].initializationDigest = init;
    if (split) {
      const other = agentComponents[name];
      components[name].server = !other ? "ops" : manifest.components[name] ? "both" : "agents";
      if (name === "hivexui") {
        const agentsDigest = imageDigest(other.image);
        if (!agentsDigest) throw new Error(`${tag}: unpinned Agents UI image`);
        components[name].agentsDigest = agentsDigest;
      }
    }
  }
  return { ...facts, components };
}
