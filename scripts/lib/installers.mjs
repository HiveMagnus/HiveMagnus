/** Render each standalone installer from the same reviewed bootstrap. */
export const installerKinds = Object.freeze({ "install-ops.sh": "ops", "install-agents.sh": "agents" });
const defaultKind = /^  local install_kind=''$/gm;

export function renderInstaller(template, kind) {
  if (!Object.values(installerKinds).includes(kind) || [...template.matchAll(defaultKind)].length !== 1)
    throw new Error("Expected one installer kind declaration and a supported kind");
  return template.replace(defaultKind, `  local install_kind='${kind}'`);
}
