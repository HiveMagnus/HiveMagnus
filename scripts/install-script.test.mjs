// Tests of public/install.sh, the bootstrap behind `curl -fsSL https://hivemagnus.com/install.sh | bash`.
// The Hive repository is a local Git repository with Ed25519-signed synthetic releases, reached
// through stub git and curl commands: nothing is downloaded or installed. The script under test
// is the published one with its pinned publisher key replaced by the fixture's.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { renderInstaller } from "./lib/installers.mjs";

const script = fileURLToPath(new URL("../public/install.sh", import.meta.url));
const source = readFileSync(script, "utf8");
const repository = "https://github.com/HiveMagnus/Hive.git";
const legacyRepository = "https://github.com/ChefTaco/hive.git";
const index = "https://api.github.com/repos/HiveMagnus/Hive/releases/latest";
const realGit = execFileSync("bash", ["-c", "command -v git"], { encoding: "utf8" }).trim();
const sha256 = value => createHash("sha256").update(value).digest("hex");
const sh = (command, args, options = {}) => execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...options });

// ---- One synthetic Hive repository for every test. ----
const fixture = mkdtempSync(join(tmpdir(), "hm-install-fixture-"));
after(() => rmSync(fixture, { recursive: true, force: true }));
const remote = join(fixture, "remote");
const git = (...args) => sh(realGit, ["-C", remote, "-c", "user.name=Synthetic Test", "-c", "user.email=test@example.com", ...args]);
const key = name => {
  sh("openssl", ["genpkey", "-algorithm", "ED25519", "-out", join(fixture, `${name}.key`)]);
  sh("openssl", ["pkey", "-in", join(fixture, `${name}.key`), "-pubout", "-out", join(fixture, `${name}.pub`)]);
  return { private: join(fixture, `${name}.key`), public: readFileSync(join(fixture, `${name}.pub`), "utf8"), sha: sha256(sh("openssl", ["pkey", "-pubin", "-in", join(fixture, `${name}.pub`), "-outform", "DER"], { encoding: "buffer" })) };
};
const sign = (file, signer) => sh("openssl", ["pkeyutl", "-sign", "-inkey", signer.private, "-rawin", "-in", file, "-out", `${file}.sig`]);
const publisher = key("publisher"), successor = key("successor"), stranger = key("stranger");
mkdirSync(join(remote, "scripts", "suite"), { recursive: true });
mkdirSync(join(remote, "releases"));
mkdirSync(join(remote, "trust"));
sh(realGit, ["init", "-q", remote]);
writeFileSync(join(remote, "hive.sh"), '#!/usr/bin/env bash\nprintf "launcher:%s\\n" "$*"\nprintf "cwd:%s\\n" "$PWD"\nprintf "from:%s\\n" "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"\n');
writeFileSync(join(remote, "scripts", "suite", "controller.sh"), "hive_runtime_files() {\n  printf '%s\\n' hive.sh \\\n    scripts/suite/controller.sh\n}\n");
const controllerDigest = () => sha256(sh("bash", ["-c", "sha256sum --zero hive.sh scripts/suite/controller.sh"], { cwd: remote, encoding: "buffer" }));
/** Commit and tag a release. `change` edits the tree after the manifest was signed. */
function release(version, { signer = publisher, trust = signer, manifestOf = version, change } = {}) {
  writeFileSync(join(remote, "trust", "publisher.pub"), trust.public);
  const manifest = join(remote, "releases", `${version}.json`);
  writeFileSync(manifest, `${JSON.stringify({ schema: 1, version: manifestOf, components: { example: { version } }, controllerSHA256: controllerDigest() }, null, 2)}\n`);
  sign(manifest, signer);
  change?.(manifest);
  git("add", "-A");
  git("commit", "-qm", `Synthetic ${version}`);
  git("tag", `v${version}`);
}
function releasePair(version, { agentsKind = "agents", agentsDigest = controllerDigest(), change } = {}) {
  const manifests = join(remote, "releases");
  mkdirSync(join(manifests, "agents"), { recursive: true });
  for (const [file, kind, digest] of [
    [`${version}.json`, "ops", controllerDigest()],
    [`agents/${version}.json`, agentsKind, agentsDigest],
  ]) {
    const manifest = join(manifests, file);
    writeFileSync(manifest, `${JSON.stringify({ schema: 1, version, kind, controllerSHA256: digest }, null, 2)}\n`);
    sign(manifest, successor);
  }
  change?.(join(manifests, "agents", `${version}.json`));
  git("add", "-A");
  git("commit", "-qm", `Synthetic pair ${version}`);
  git("tag", `v${version}`);
}
/** A rotation statement in the shape Hive's publisher-key-rotation.sh writes, signed by `signer`. */
function rotation(first, signer = publisher) {
  mkdirSync(join(remote, "trust", "rotations"), { recursive: true });
  const statement = join(remote, "trust", "rotations", "0001.json");
  writeFileSync(statement, `${JSON.stringify({ schema: 1, kind: "hive-publisher-key-rotation", retiredKeySHA256: publisher.sha, nextKeySHA256: successor.sha, retiredKey: publisher.public, nextKey: successor.public, firstRelease: first }, null, 2)}\n`);
  sign(statement, signer);
}
release("3.0.0");
release("3.0.1");
release("3.0.2", { change: () => writeFileSync(join(remote, "hive.sh"), '#!/usr/bin/env bash\necho "launcher:CHANGED AFTER SIGNING"\n') });
git("checkout", "-q", "v3.0.1", "--", "hive.sh");
release("3.0.3", { signer: stranger });
release("3.0.4", { change: manifest => writeFileSync(manifest, readFileSync(manifest, "utf8").replace('"example"', '"another"')) });
release("3.0.5", { change: manifest => { cpSync(join(remote, "releases", "3.0.1.json"), manifest); cpSync(join(remote, "releases", "3.0.1.json.sig"), `${manifest}.sig`); } });
release("1.2.2");
// A key rotation: from 3.1.0 the successor signs, vouched for by a statement the retired key signed.
rotation("3.1.0");
release("3.1.0", { signer: successor });
release("3.0.9", { signer: successor });
rotation("3.1.0", successor);
release("3.1.1", { signer: successor });
rotation("3.1.0");
releasePair("4.0.0");
releasePair("4.0.1", { agentsKind: "ops" });
releasePair("4.0.2", { change: manifest => writeFileSync(`${manifest}.sig`, "damaged signature") });
releasePair("4.0.3", { agentsDigest: "a".repeat(64) });
releasePair("4.0.4", { change: manifest => rmSync(manifest) });

const pinned = /^(  local publisher=)[a-f0-9]{64}$/m;
const underTest = source.replace(pinned, `$1${publisher.sha}`);

/** A sandbox: its own home, stub commands first on PATH, and the script with the fixture's key pinned. */
function sandbox(t, { system = "Linux", machine = "x86_64", latest = "3.0.1", api, kind } = {}) {
  const root = mkdtempSync(join(tmpdir(), "hm-install-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, "bin");
  mkdirSync(bin);
  const stub = (name, body) => { writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${body}\n`); chmodSync(join(bin, name), 0o755); };
  stub("uname", `case "$1" in -s) echo ${system};; -m) echo ${machine};; esac`);
  // Clones come from the fixture and keep the public origin; everything else is the real git.
  stub("git", `
if [[ " $* " == *" clone "* ]]; then
  printf '%s\\n' "$*" >> "${root}/git.log"
  target=\${*: -1}; tag=''; url=\${*: -2:1}
  [[ "$url" == "${repository}" ]] || exit 97
  while (($#)); do if [[ $1 == --branch ]]; then tag=$2; fi; shift; done
  "${realGit}" -c core.hooksPath=/dev/null -c advice.detachedHead=false clone -q --no-hardlinks --branch "$tag" "${remote}" "$target" 2>/dev/null || exit 1
  exec "${realGit}" -C "$target" remote set-url origin "${repository}"
fi
exec "${realGit}" "$@"`);
  writeFileSync(join(root, "api.json"), api ?? JSON.stringify({ tag_name: `v${latest}`, draft: false, prerelease: false, body: 'Notes that quote \\"tag_name\\": \\"v9.9.9\\"' }, null, 2));
  stub("curl", `printf '%s\\n' "$*" >> "${root}/curl.log"\n[[ "\${*: -1}" == "${index}" || "\${*: -1}" == "${index.replace(/latest$/, "")}tags/v"* ]] || exit 96\n[[ -z "\${CURL_FAILS:-}" ]] || exit 22\ncat "${root}/api.json"`);
  writeFileSync(join(root, "install.sh"), kind ? renderInstaller(underTest, kind) : underTest);
  writeFileSync(join(root, "installation.json"), JSON.stringify({ kind: kind ?? "agents" }));
  const environment = env => ({ PATH: `${bin}:/usr/bin:/bin`, HOME: join(root, "home"), ...env });
  const run = (args = [], env = {}) => spawnSync("bash", [join(root, "install.sh"), ...args], { encoding: "utf8", cwd: root, input: "", env: environment(env) });
  const read = name => (existsSync(join(root, name)) ? readFileSync(join(root, name), "utf8") : "");
  return { root, run, environment, releases: join(root, "home", ".local", "share", "hive", "releases"), clones: () => read("git.log"), lookups: () => read("curl.log") };
}
const refused = (result, message) => {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, message);
  assert.doesNotMatch(result.stdout, /launcher:/, "a refused release was run");
};

test("the script parses and runs only from its last line", () => {
  assert.equal(spawnSync("bash", ["-n", script]).status, 0);
  const lines = source.trimEnd().split("\n");
  assert.equal(lines.at(-1), 'main "$@"; exit', "a truncated download must not run a partial script");
  const body = lines.slice(lines.indexOf("main() {"), lines.lastIndexOf("}") + 1);
  const outside = lines.filter(line => !body.includes(line) && line.trim() && !line.startsWith("#"));
  assert.deepEqual(outside, ["set -Eeuo pipefail", "umask 077", 'main "$@"; exit']);
});

test("it names only the Hive repository, its release index and the site", () => {
  const urls = [...source.matchAll(/https?:\/\/[^\s"')]+/g)].map(match => match[0].replace(/\.$/, ""));
  const expected = new Set([
    repository, legacyRepository, index,
    "https://github.com/HiveMagnus/HiveMagnus/blob/main/public/install.sh",
    "https://hivemagnus.com/install.sh", "https://hivemagnus.com/guides/hive.md",
  ]);
  assert.deepEqual(new Set(urls), expected);
});

test("it pins one publisher key and takes it from nowhere else", () => {
  assert.equal(source.match(/local publisher=/g).length, 1);
  assert.match(source, pinned);
  assert.notEqual(underTest, source, "the fixture key was not pinned into the copy under test");
  assert.doesNotMatch(source, /\$\{?[A-Z_]*PUBLISHER/, "the pinned key must not be read from the environment");
});

test("without a terminal, guided setup is refused before anything is fetched", t => {
  const box = sandbox(t);
  // setsid detaches the controlling terminal, so /dev/tty cannot be opened, as in a pipeline or a CI job.
  const result = spawnSync("setsid", ["--wait", "bash", join(box.root, "install.sh")], { encoding: "utf8", cwd: box.root, input: "", env: box.environment() });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /needs a terminal/);
  assert.equal(box.clones() + box.lookups(), "");
});

test("it fetches the newest published release, verifies it and runs it from the caller's directory", t => {
  const box = sandbox(t);
  const result = spawnSync("setsid", ["--wait", "bash", join(box.root, "install.sh"), "plan", "--config", "installation.json"], { encoding: "utf8", cwd: box.root, input: "", env: box.environment() });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^launcher:plan --config installation\.json$/m);
  assert.match(result.stdout, new RegExp(`^cwd:${box.root}$`, "m"));
  assert.match(result.stdout, new RegExp(`^from:${join(box.releases, "3.0.1")}$`, "m"));
  assert.match(result.stderr, /verified release 3\.0\.1/);
  assert.match(box.clones(), new RegExp(`clone --quiet --depth 1 --single-branch --branch v3\\.0\\.1 ${repository} ${box.releases}/\\.download-`));
  assert.equal(box.lookups().trim().split("\n").length, 1);
  // The launcher keeps its releases private and finds this checkout where it would put its own.
  assert.equal(sh("stat", ["-c", "%a", box.releases]).trim(), "700");
});

test("a named release is the one fetched, without asking the release index", t => {
  const box = sandbox(t);
  const result = box.run(["upgrade", "--release", "3.0.0", "--yes"], { CURL_FAILS: "1" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^launcher:upgrade --release 3\.0\.0 --yes$/m);
  assert.match(result.stdout, new RegExp(`^from:${join(box.releases, "3.0.0")}$`, "m"));
  assert.equal(box.lookups(), "");
});

test("a latest request passes the verified version to the signed controller", t => {
  const box = sandbox(t);
  const result = box.run(["plan", "--release", "latest"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^launcher:plan --release 3\.0\.1$/m);
  assert.equal(box.lookups().trim().split("\n").length, 1);
});

test("the Hive 4 installers are standalone and hand off their verified kind to the tagged controller", async t => {
  for (const kind of ["ops", "agents"]) {
    await t.test(kind, t => {
      const box = sandbox(t, { latest: "4.0.0", kind });
      assert.equal(spawnSync("bash", ["-n", join(box.root, "install.sh")]).status, 0);
      const result = box.run(["--config", "installation.json", "--release", "4.0.0", "--non-interactive", "--yes"]);
      assert.equal(result.status, 0, result.stderr);
      const checkout = join(box.releases, "4.0.0");
      const manifest = join(checkout, "releases", kind === "agents" ? "agents/4.0.0.json" : "4.0.0.json");
      const args = `install --config installation.json --release 4.0.0 --manifest ${manifest} --signature ${manifest}.sig --trust-key ${join(checkout, "trust", "publisher.pub")} --non-interactive --yes`;
      assert.ok(result.stdout.split("\n").includes(`launcher:${args}`));
      assert.match(box.lookups(), /\/tags\/v4\.0\.0/);
    });
  }
});

test("install.sh offers a terminal choice for a published Hive 4 release", t => {
  const box = sandbox(t, { latest: "4.0.0" });
  const nonInteractive = spawnSync("setsid", ["--wait", "bash", join(box.root, "install.sh"), "--config", "installation.json"], { encoding: "utf8", cwd: box.root, input: "", env: box.environment() });
  refused(nonInteractive, /choose install-ops\.sh or install-agents\.sh/);
  assert.equal(box.clones(), "");
  const result = spawnSync("script", ["-qec", "bash install.sh --config installation.json", "/dev/null"], { encoding: "utf8", cwd: box.root, input: "agents\n", env: box.environment() });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Choose an installation kind/);
  assert.match(result.stdout, /--manifest .*\/releases\/agents\/4\.0\.0\.json/);
});

test("the Agent installer hands guided setup to the verified release controller", t => {
  const box = sandbox(t, { latest: "4.0.0", kind: "agents" });
  refused(box.run(["--release", "4.0.0", "--non-interactive"]), /requires --config FILE/);
  const result = spawnSync("script", ["-qec", "bash install.sh --release 4.0.0", "/dev/null"],
    { encoding: "utf8", cwd: box.root, input: "", env: box.environment() });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /^launcher:install --kind agents --release 4\.0\.0\r?$/m);
});

test("the Hive 4 installer refuses unpublished tags, mismatched kinds, unsafe options and bad pairs", async t => {
  await t.test("an unpublished exact tag is refused before cloning", t => {
    const box = sandbox(t, { kind: "agents" });
    refused(box.run(["--release", "4.0.0", "--config", "installation.json"], { CURL_FAILS: "1" }), /not a published stable release/);
    assert.equal(box.clones(), "");
  });
  await t.test("a draft or prerelease is refused", t => {
    for (const visibility of [{ draft: true }, { prerelease: true }]) {
      const box = sandbox(t, { kind: "ops", api: JSON.stringify({ tag_name: "v4.0.0", draft: false, prerelease: false, ...visibility }) });
      refused(box.run(["--config", "installation.json"]), /not a published stable release/);
      assert.equal(box.clones(), "");
    }
  });
  await t.test("the dedicated installer refuses a suite 3 release", t => {
    const box = sandbox(t, { kind: "agents" });
    refused(box.run(["--config", "installation.json"]), /require a published Hive 4 release/);
    assert.equal(box.clones(), "");
  });
  await t.test("an opposite-kind configuration and token or trust arguments stay outside the controller", t => {
    const box = sandbox(t, { latest: "4.0.0", kind: "agents" });
    writeFileSync(join(box.root, "ops.json"), '{"kind":"ops"}');
    writeFileSync(join(box.root, "empty.json"), "");
    refused(box.run(["--config", "ops.json"]), /installation kind agents/);
    refused(box.run(["--config", "empty.json"]), /installation kind agents/);
    for (const option of ["--join-token", "--trust-key", "--manifest"]) {
      const result = box.run(["--config", "installation.json", option, "opaque-placeholder"]);
      refused(result, /installers accept only/);
      assert.doesNotMatch(result.stdout + result.stderr, /opaque-placeholder/);
    }
    refused(box.run(["--config", "installation.json", "--release", "4.0.0", "--release", "4.0.0"]), /name the verified release once/);
    assert.equal(box.clones(), "");
  });
  for (const [version, message] of [
    ["4.0.1", /does not name release .* kind agents/],
    ["4.0.2", /not signed by the Hive publisher key/],
    ["4.0.3", /controller .* is not the one release/],
    ["4.0.4", /no regular releases\/agents\//],
  ]) {
    await t.test(`bad pair ${version} is refused even from the Ops installer`, t => {
      const box = sandbox(t, { latest: version, kind: "ops" });
      refused(box.run(["--config", "installation.json"]), message);
    });
  }
});

test("a second run reuses the verified checkout instead of cloning again", t => {
  const box = sandbox(t);
  assert.equal(box.run(["plan"]).status, 0);
  sh(realGit, ["-C", join(box.releases, "3.0.1"), "remote", "set-url", "origin", legacyRepository]);
  const again = box.run(["status"]);
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /^launcher:status$/m);
  assert.match(again.stderr, /using the release already in/);
  assert.equal(box.clones().match(/clone/g).length, 1);
});

test("HIVE_LAUNCHER_DIR chooses where releases are kept", t => {
  const box = sandbox(t);
  const directory = join(box.root, "elsewhere");
  assert.equal(box.run(["plan"], { HIVE_LAUNCHER_DIR: directory }).status, 0);
  assert.ok(existsSync(join(directory, "3.0.1", "hive.sh")));
  assert.ok(!existsSync(box.releases));
});

test("a release that does not verify is never run", async t => {
  for (const [version, message] of [
    ["3.0.2", /the controller in .* is not the one release 3\.0\.2 signed/],
    ["3.0.3", /signed by a publisher key this script does not know/],
    ["3.0.4", /the manifest of release 3\.0\.4 is not signed by the Hive publisher key/],
    ["3.0.5", /the signed manifest in release 3\.0\.5 is not that release's/],
    ["1.2.2", /release 1\.2\.2 is not a suite release/],
    ["3.9.9", /could not fetch release 3\.9\.9/],
  ]) {
    await t.test(version, t => {
      const box = sandbox(t);
      refused(box.run(["plan", "--release", version]), message);
      // The same refusal when the release index names it as the newest.
      const viaIndex = sandbox(t, { latest: version });
      refused(viaIndex.run(["plan"]), message);
    });
  }
});

test("a publisher key rotation is followed only through a statement the retired key signed", async t => {
  await t.test("a release signed by the next key runs", t => {
    const box = sandbox(t, { latest: "3.1.0" });
    const result = box.run(["plan"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /verified release 3\.1\.0/);
  });
  await t.test("a release older than the next key's first release is refused", t => {
    refused(sandbox(t).run(["plan", "--release", "3.0.9"]), /release 3\.0\.9 is older than its publisher key, which signs releases from 3\.1\.0/);
  });
  await t.test("a statement the next key signed for itself is refused, with what to do", t => {
    const result = sandbox(t).run(["plan", "--release", "3.1.1"]);
    refused(result, /no signed rotation leads to it from the key it trusts/);
    assert.match(result.stderr, /fetch this script again from https:\/\/hivemagnus\.com\/install\.sh/);
  });
});

test("a checkout that is not the release is refused", async t => {
  const prepared = t => { const box = sandbox(t); assert.equal(box.run(["plan"]).status, 0); return { box, checkout: join(box.releases, "3.0.1") }; };
  await t.test("a changed file", t => {
    const { box, checkout } = prepared(t);
    writeFileSync(join(checkout, "hive.sh"), "#!/usr/bin/env bash\necho launcher:CHANGED\n");
    refused(box.run(["plan"]), /has local changes/);
  });
  await t.test("an added file", t => {
    const { box, checkout } = prepared(t);
    writeFileSync(join(checkout, "scripts", "added.sh"), "echo added\n");
    refused(box.run(["plan"]), /has local changes/);
  });
  await t.test("a change committed and tagged over the release", t => {
    const { box, checkout } = prepared(t);
    writeFileSync(join(checkout, "hive.sh"), "#!/usr/bin/env bash\necho launcher:CHANGED\n");
    sh(realGit, ["-C", checkout, "-c", "user.name=Synthetic Test", "-c", "user.email=test@example.com", "commit", "-qam", "Synthetic change"]);
    sh(realGit, ["-C", checkout, "tag", "-f", "v3.0.1"]);
    refused(box.run(["plan"]), /is not the one release 3\.0\.1 signed/);
  });
  await t.test("another release in its place", t => {
    const { box, checkout } = prepared(t);
    sh(realGit, ["-C", checkout, "fetch", "-q", "--depth", "1", remote, "refs/tags/v3.0.0:refs/tags/v3.0.0"]);
    sh(realGit, ["-C", checkout, "-c", "advice.detachedHead=false", "checkout", "-q", "v3.0.0"]);
    refused(box.run(["plan"]), /is not at the tag of release 3\.0\.1/);
  });
  await t.test("another origin", t => {
    const { box, checkout } = prepared(t);
    sh(realGit, ["-C", checkout, "remote", "set-url", "origin", "https://example.com/other.git"]);
    refused(box.run(["plan"]), /was not cloned from/);
  });
  await t.test("a directory that is no checkout, or a link", t => {
    const box = sandbox(t);
    mkdirSync(join(box.releases, "3.0.1"), { recursive: true });
    refused(box.run(["plan"]), /is not a release checkout of this account/);
    rmSync(join(box.releases, "3.0.1"), { recursive: true });
    symlinkSync(remote, join(box.releases, "3.0.1"));
    refused(box.run(["plan"]), /is not a release checkout of this account/);
    assert.equal(box.clones(), "");
  });
});

test("an answer from the release index that names no release is refused", async t => {
  for (const [name, options, env] of [
    ["the index cannot be reached", {}, { CURL_FAILS: "1" }],
    ["no tag", { api: "{}" }, {}],
    ["not a version", { api: '{"tag_name": "v../../x"}' }, {}],
    ["a prerelease tag", { api: '{"tag_name": "v3.2.0-rc.1"}' }, {}],
  ]) {
    await t.test(name, t => {
      const box = sandbox(t, options);
      refused(box.run(["plan"], env), /could not find the newest published release/);
      assert.equal(box.clones(), "");
    });
  }
});

test("other systems and architectures are refused before anything is fetched", async t => {
  for (const [options, message] of [[{ system: "Darwin" }, /installs on Linux/], [{ machine: "riscv64" }, /unsupported architecture riscv64/]]) {
    await t.test(JSON.stringify(options), t => {
      const box = sandbox(t, options);
      const result = box.run(["plan"]);
      assert.equal(result.status, 1);
      assert.match(result.stderr, message);
      assert.equal(box.clones() + box.lookups(), "");
    });
  }
});
