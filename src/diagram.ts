import { projects, type ProjectId } from "./content";
import { icon, iconPaths } from "./icons";

// The architecture, drawn twice from the same labels: an SVG diagram for wide screens and a stacked
// map of buttons for narrow ones. CSS shows one of them; both select a product for the detail panel.
// The page's CSP allows no inline styles, so the SVG is styled by classes in style.css.

const label: Record<ProjectId, string> = {
  hive: "installs · joins · upgrades · backs up",
  hivexui: "Ops and Agents editions",
  oathweave: "sign-in · scoped tokens",
  hivemem: "long-term memory",
  hiveskills: "reviewed skills",
  emberfold: "context fitting",
  emberpath: "one model endpoint",
  magnus: "fleet · hosts",
  ardentstudio: "team projects",
  embermend: "remediation",
  cindertrace: "security cases",
  chattermost: "chat",
  ardent: "runtime · tasks · tools",
  lucent: "cognition",
};
// Ardent Project Studio is "Studio" where space is short, as in HiveXUI's own navigation.
const shortName = (id: ProjectId) => (id === "ardentstudio" ? "Studio" : projects[id].name);

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function node(id: ProjectId, x: number, y: number, width: number, height = 56) {
  return `<g class="dg-node atlas-node project-${id}" data-project="${id}" role="button" tabindex="0" aria-pressed="false" aria-label="${escape(`${projects[id].name}: ${projects[id].job}`)}">
    <rect class="dg-box" x="${x}" y="${y}" width="${width}" height="${height}" rx="7"/>
    <rect class="dg-accent" x="${x}" y="${y + 10}" width="3" height="${height - 20}" rx="1.5"/>
    <svg class="dg-icon" x="${x + 13}" y="${y + height / 2 - 9}" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">${iconPaths(id)}</svg>
    <text class="dg-name" x="${x + 40}" y="${y + height / 2 - 3}">${shortName(id)}</text>
    <text class="dg-sub" x="${x + 40}" y="${y + height / 2 + 14}">${label[id]}</text>
  </g>`;
}
function fixed(name: string, sub: string, x: number, y: number, width: number, height = 56) {
  return `<g class="dg-fixed"><rect class="dg-box" x="${x}" y="${y}" width="${width}" height="${height}" rx="7"/><text class="dg-name" x="${x + 14}" y="${y + height / 2 - 3}">${name}</text><text class="dg-sub" x="${x + 14}" y="${y + height / 2 + 14}">${sub}</text></g>`;
}
const pill = (text: string, x: number, y: number, width: number) =>
  `<g class="dg-pill"><rect x="${x}" y="${y}" width="${width}" height="32" rx="16"/><text x="${x + width / 2}" y="${y + 20}" text-anchor="middle">${text}</text></g>`;
const edge = (d: string) => `<path class="dg-edge" d="${d}" marker-end="url(#dg-arrow)"/>`;

/** Wide screens: the Ops server, the Agent servers joined to it, and what is yours rather than Hive's. */
function architectureSvg() {
  return `<svg class="dg" viewBox="0 0 960 700" role="group" aria-labelledby="dg-title dg-desc">
    <title id="dg-title">How the Ops server and Agent servers fit together</title>
    <desc id="dg-desc">Operators reach the Ops server, which runs Oathweave, Magnus, the Hive Registry and optionally Cindertrace, Embermend and Ardent Project Studio. Agents, apps and people reach Agent servers, which run Emberpath, HiveMem, HiveSkills, Emberfold, ChatterMost, a Magnus host agent and the agent profiles, such as Ardent with the optional Lucent extension. The Ops server calls into each Agent server; an Agent server calls back only for sign-in, its own Registry record and its host agent's Magnus link. Hive and HiveXUI are installed on both. Emberpath routes model requests to inference you run outside Hive.</desc>
    <defs><marker id="dg-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-arrowhead" d="M1 1 9 5 1 9z"/></marker></defs>

    <g class="dg-actor"><rect x="120" y="14" width="200" height="48" rx="24"/><text class="dg-name" x="220" y="35" text-anchor="middle">Operators</text><text class="dg-sub" x="220" y="51" text-anchor="middle">fleet, identity, security</text></g>
    <g class="dg-actor"><rect x="630" y="14" width="220" height="48" rx="24"/><text class="dg-name" x="740" y="35" text-anchor="middle">Agents, apps and people</text><text class="dg-sub" x="740" y="51" text-anchor="middle">models, memory, skills, chat</text></g>
    ${edge("M220 62V130")}${edge("M740 62V130")}

    <rect class="dg-boundary" x="20" y="96" width="400" height="390" rx="12"/>
    <text class="dg-layer" x="36" y="121">OPS SERVER · ONE PER TENANT</text>
    <g class="dg-ingress"><rect x="36" y="132" width="368" height="28" rx="5"/><text x="220" y="151" text-anchor="middle">INGRESS · HIVE:MAGNUS OPS</text></g>
    ${node("oathweave", 36, 176, 180)}${node("magnus", 224, 176, 180)}
    ${node("cindertrace", 36, 244, 180)}${node("embermend", 224, 244, 180)}
    ${node("ardentstudio", 36, 312, 180)}${fixed("Hive Registry", "a record per server", 224, 312, 180)}
    <text class="dg-note" x="36" y="400">Cindertrace, Embermend and Studio are optional.</text>
    <text class="dg-note" x="36" y="420">Never runs agents: Magnus refuses profiles here.</text>
    <text class="dg-note" x="36" y="440">Reached by operators only.</text>

    <rect class="dg-stack" x="552" y="108" width="400" height="390" rx="12"/>
    <rect class="dg-boundary" x="540" y="96" width="400" height="390" rx="12"/>
    <text class="dg-layer" x="556" y="121">AGENT SERVER · ONE OR MORE</text>
    <g class="dg-ingress"><rect x="556" y="132" width="368" height="28" rx="5"/><text x="740" y="151" text-anchor="middle">INGRESS · HIVE:MAGNUS AGENTS</text></g>
    ${node("emberpath", 556, 176, 180)}${node("hivemem", 744, 176, 180)}
    ${node("hiveskills", 556, 244, 180)}${node("emberfold", 744, 244, 180)}
    ${node("chattermost", 556, 312, 180)}${fixed("Magnus host agent", "linked to Ops", 744, 312, 180)}
    <rect class="dg-yours" x="556" y="380" width="368" height="94" rx="9"/>
    <text class="dg-layer" x="908" y="398" text-anchor="end">AGENT PROFILES</text>
    ${node("ardent", 566, 410, 180, 52)}${node("lucent", 754, 410, 160, 52)}

    ${edge("M420 214H538")}
    <text class="dg-flow" x="480" y="204" text-anchor="middle">OPS CALLS IN</text>
    ${edge("M540 330H422")}
    <text class="dg-flow" x="480" y="350" text-anchor="middle">3 CALLS BACK</text>

    <rect class="dg-boundary" x="20" y="524" width="600" height="116" rx="12"/>
    <text class="dg-layer" x="36" y="548">ON BOTH KINDS OF SERVER</text>
    ${node("hive", 36, 566, 280)}${node("hivexui", 326, 566, 280)}

    <rect class="dg-yours" x="660" y="524" width="280" height="160" rx="12"/>
    <text class="dg-layer" x="680" y="550">YOUR MODELS · OUTSIDE HIVE</text>
    ${edge("M900 486V522")}
    <text class="dg-flow" x="890" y="510" text-anchor="end">ROUTES /V1 REQUESTS</text>
    ${pill("Hosted APIs", 680, 566, 116)}${pill("Ollama", 806, 566, 114)}${pill("llama.cpp", 680, 608, 116)}${pill("vLLM", 806, 608, 114)}
    <text class="dg-note" x="680" y="668">Verified by Hive, never installed by it</text>
  </svg>`;
}

const button = (id: ProjectId, text: string) =>
  `<button type="button" class="atlas-node project-${id}" data-project="${id}" aria-pressed="false">${icon(id)}<span><strong>${projects[id].name}</strong><small>${text}</small></span></button>`;

/** Narrow screens: the same servers, top to bottom. */
function architectureMap() {
  return `<div class="atlas-map">
    <div class="architecture-layer"><span class="layer-label">OPS SERVER · ONE PER TENANT</span><div class="node-grid">${button("oathweave", "The tenant’s only sign-in")}${button("magnus", "Fleet &amp; agent profiles")}${button("cindertrace", "Security cases · optional")}${button("embermend", "Remediation · optional")}${button("ardentstudio", "Team projects · optional")}</div><p>With the Hive Registry. Never runs agents; reached by operators only.</p></div>
    <div class="architecture-flow" aria-hidden="true">↕ <span>OPS CALLS IN · THE AGENT SERVER CALLS BACK FOR SIGN-IN, ITS RECORD AND ITS MAGNUS LINK ONLY</span></div>
    <div class="architecture-layer"><span class="layer-label">AGENT SERVER · ONE OR MORE</span><div class="node-grid">${button("emberpath", "One model endpoint")}${button("hivemem", "Long-term memory")}${button("hiveskills", "Reviewed skills")}${button("emberfold", "Context fitting")}${button("chattermost", "Chat")}</div><p>With a Magnus host agent linked to Ops.</p></div>
    <div class="architecture-layer is-yours"><span class="layer-label">AGENT PROFILES · ON AN AGENT SERVER</span><div class="node-grid">${button("ardent", "Runtime · bundles Emberfold")}${button("lucent", "Optional cognition extension")}</div></div>
    <div class="architecture-layer"><span class="layer-label">ON BOTH KINDS OF SERVER</span><div class="node-grid">${button("hive", "Installs · joins · upgrades")}${button("hivexui", "Ops and Agents editions")}</div></div>
    <div class="architecture-layer is-yours"><span class="layer-label">YOUR MODELS · OUTSIDE HIVE</span><p>Emberpath routes to hosted APIs, Ollama, llama.cpp or vLLM. Hive verifies the endpoints and never installs a model.</p></div>
  </div>`;
}

export const architecture = () =>
  `<div class="atlas-figure"><div class="atlas-diagram">${architectureSvg()}</div>${architectureMap()}<p class="atlas-legend">Solid boxes are installed by Hive: one Ops server, and as many Agent servers as you need, each joined to it. Dashed areas are yours: the agent profiles Magnus manages and the models you run. Select a product to see what it does and what it connects to.</p></div>`;
