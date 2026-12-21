// With the local preview open in Playwright CLI:
// playwright-cli run-code --filename scripts/check-browser.js
async function checkBrowser(page) {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const hasEcosystemLinks = hrefs => { const destinations = new Set(hrefs); return destinations.has("https://github.com/HiveMagnus") && destinations.has("https://www.npmjs.com/~hivemagnus"); };
  const errors = [], consoleErrors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
  await page.goto(new URL("/", page.url()).href);
  await page.locator(".atlas-node").first().waitFor({ state: "attached" });
  // The fourteen products: the two on both kinds of server, then the Ops server's, then the Agent servers'.
  const products = { hive: "Hive", hivexui: "HiveXUI", oathweave: "Oathweave", magnus: "Magnus", cindertrace: "Cindertrace", embermend: "Embermend", ardentstudio: "Ardent Project Studio", emberpath: "Emberpath", hivemem: "HiveMem", hiveskills: "HiveSkills", emberfold: "Emberfold", chattermost: "ChatterMost", ardent: "Ardent", lucent: "Lucent" };
  const ids = Object.keys(products);
  const walkthroughs = page.locator(".demo-tabs");
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  let clipboardChecks = 0;

  const sectionOrder = await page.locator("main > section").evaluateAll(sections => sections.map(section => section.id));
  assert(JSON.stringify(sectionOrder) === JSON.stringify(["top", "uses", "install", "atlas", "projects", "paths", "walkthroughs", "agents", "start"]), `Hero, why, install, architecture, products, pieces, walkthroughs, docs, closing call: ${sectionOrder}`);
  for (const href of await page.locator(".main-nav a").evaluateAll(links => links.map(link => link.getAttribute("href")))) assert(href && await page.locator(href).count() === 1, `Navigation target ${href}`);
  assert(await page.locator("h1").textContent().then(t => t.includes("open source stack") && t.includes("you run yourself")), "Headline");

  // The two deployments are in the hero, each with its install command, and the scripts they name are served.
  const kinds = {
    ops: { name: "Ops server", command: "curl -fsSL https://hivemagnus.com/install-ops.sh | bash", script: "/install-ops.sh" },
    agents: { name: "Agent server", command: "curl -fsSL https://hivemagnus.com/install-agents.sh | bash", script: "/install-agents.sh" },
  };
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const startChoices = page.getByRole("navigation", { name: "Choose how to start" });
  await startChoices.getByRole("link", { name: "Build your first agent" }).click();
  assert(new URL(page.url()).hash === "#build-agent", "Developer entry reaches the executable starter");
  const starter = page.locator("#build-agent");
  await starter.getByRole("button", { name: "Copy the agent quickstart" }).click();
  assert((await page.evaluate(() => navigator.clipboard.readText())).includes("local.mjs demo"), "Starter copies runnable commands");
  clipboardChecks++;
  await page.evaluate(() => window.scrollTo(0, 0));
  assert(await page.locator(".hero .deploy-card").count() === 2, "The hero shows the two deployments");
  for (const [kind, { name, command, script: path }] of Object.entries(kinds)) {
    const card = page.locator(`.hero .deploy-${kind}`);
    assert(await card.locator("h2").textContent() === name, `${name} card`);
    const box = card.locator(".command");
    assert(await box.locator("code").textContent() === command, `${name} install command in the hero`);
    assert(await box.evaluate(el => { const r = el.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), `The ${name} install command is visible without scrolling at 1440 by 1000`);
    await box.getByRole("button", { name: `Copy the ${name} install command` }).click();
    assert(await clipboard() === command, `${name} hero clipboard`); clipboardChecks++;
    await card.getByRole("link", { name: `What the ${name} installer does` }).click();
    assert(new URL(page.url()).hash === `#install-${kind}`, `${name} card links to its installer`);
    const script = await page.request.get(new URL(path, page.url()).href);
    const scriptText = await script.text();
    assert(script.ok() && scriptText.startsWith("#!/usr/bin/env bash\n") && scriptText.trimEnd().endsWith('main "$@"; exit') && scriptText.includes("https://github.com/HiveMagnus/Hive.git") && scriptText.includes(`local install_kind='${kind}'`), `${path} is served whole, names the Hive repository and installs its kind`);
    await page.locator(".start-section").getByRole("button", { name: `Copy the ${name} install command` }).click();
    assert(await clipboard() === command, `${name} closing clipboard`); clipboardChecks++;
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  assert(await page.locator(".proof-strip > div").count() === 4, "Four proof points");

  assert(await page.locator(".use-case").count() === 8, "Eight outcomes");
  for (const href of await page.locator(".use-case-uses a").evaluateAll(links => links.map(link => link.getAttribute("href")))) assert(href && await page.locator(href).count() === 1, `Use case link ${href}`);

  // Each installer: three ways to start it, what it does, and what follows both.
  for (const [kind, { name, command }] of Object.entries(kinds)) {
    const block = page.locator(`#install-${kind}`);
    const ways = block.locator(".way-tabs").getByRole("tab");
    assert(await ways.count() === 3, `Three ways to start the ${name} install`);
    const expectedWays = { "One line": command, "Read it first": `curl -fsSL https://hivemagnus.com/install-${kind}.sh -o install-${kind}.sh\nless install-${kind}.sh\nbash install-${kind}.sh`, "From a clone": `git clone https://github.com/HiveMagnus/Hive.git hive && cd hive && ./hive.sh install --kind ${kind} --release latest` };
    for (const [label, code] of Object.entries(expectedWays)) {
      await ways.filter({ hasText: label }).click();
      assert(await block.locator(".way-code").textContent() === code, `${name}: ${label} commands`);
      assert(await block.locator(".way-panel").getAttribute("aria-labelledby") === await ways.filter({ hasText: label }).getAttribute("id"), `${name}: ${label} labels the panel`);
      await block.getByRole("button", { name: `Copy these ${name} install commands` }).click();
      assert(await clipboard() === code, `${name}: ${label} clipboard`); clipboardChecks++;
    }
    await ways.last().focus();
    await page.keyboard.press("ArrowRight");
    assert(await ways.first().getAttribute("aria-selected") === "true" && await ways.first().evaluate(el => el === document.activeElement), `${name} install tabs wrap with the arrow keys`);
    assert(await block.locator(".install-steps li").count() === 4, `Four ${name} install steps`);
  }
  assert(await page.locator(".install-section").textContent().then(t => t.includes("Docker Engine") && t.includes("TLS certificate") && t.includes("join token") && t.includes("only when you agree") && t.includes("fingerprint")), "Prerequisites, consent, joining and approval are explained");
  assert(await page.locator(".after-install li").count() === 3, "Three steps after the install");
  assert(await page.locator(".after-install").textContent().then(t => t.includes("bootstrap account") && t.includes("Access") && !t.includes("admin-access")), "After-install names the bootstrap sign-in and per-server access");
  assert(await page.locator("#install-3x").textContent().then(t => t.includes("retires Suite 3 migration") && t.includes("Suite 3 compatibility")), "Hive 3 migration retirement is visible");
  assert(await page.locator(".platforms").textContent().then(t => /Linux/.test(t) && /macOS.*coming/.test(t) && /Windows.*coming/.test(t)), "Platform availability");
  assert(await page.locator(".dev-pieces li").count() === 8, "Eight developer building blocks, including HiveCommon and canvas-word");
  assert(await page.locator(".build-section").textContent().then(t => t.includes("@hivemagnus/ardent") && t.includes("custom")), "Developer section names packages and the custom profile");

  // Architecture: the SVG diagram on wide screens.
  assert(await page.locator(".atlas-diagram").isVisible() && !await page.locator(".atlas-map").isVisible(), "Wide screens show the diagram");
  for (const [id, name] of Object.entries(products)) {
    const node = page.locator(`.atlas-diagram .atlas-node[data-project="${id}"]`);
    await node.click();
    assert(await node.getAttribute("aria-pressed") === "true", `${name} architecture selection`);
    assert(await page.locator("#atlas-detail h3").textContent() === name, `${name} architecture details`);
    await page.locator("#atlas-detail .detail-main > a").click();
    assert(new URL(page.url()).hash === `#interface-${id}`, `${name} architecture link`);
  }
  await page.locator('.atlas-diagram .atlas-node[data-project="lucent"]').focus();
  await page.keyboard.press("Enter");
  assert(await page.locator("#atlas-detail h3").textContent() === "Lucent", "Diagram nodes answer the keyboard");
  await page.locator('.atlas-diagram .atlas-node[data-project="magnus"]').focus();
  await page.keyboard.press(" ");
  assert(await page.locator("#atlas-detail h3").textContent() === "Magnus", "Diagram nodes answer the space bar");
  assert(await page.locator(".atlas-diagram svg.dg").textContent().then(t => t.includes("HIVE:MAGNUS OPS") && t.includes("HIVE:MAGNUS AGENTS") && t.includes("3 CALLS BACK") && t.includes("AGENT PROFILES") && t.includes("OUTSIDE HIVE") && t.includes("Hive Registry")), "Diagram names both servers, the calls between them, the agent profiles and external inference");

  const dialog = page.getByRole("dialog", { name: /Get your host ready/ });
  const setupButton = page.locator(".tailscale-recommendation [data-open-tailscale]");
  assert(await page.locator(".tailscale-recommendation a").first().getAttribute("href") === "https://tailscale.com/download", "Tailscale recommendation links to download");
  await setupButton.click();
  assert(await dialog.isVisible(), "Setup modal opens");
  assert(await dialog.locator("li").count() === 4, "Four setup steps");
  assert(await dialog.textContent().then(t => t.includes("MagicDNS") && t.includes("HTTPS Certificates") && t.includes("does not install or sign") && t.includes("schedule")), "Accurate Tailscale preparation and renewal");
  assert(await dialog.getByRole("link", { name: /Tailscale’s HTTPS guide/ }).getAttribute("href") === "https://tailscale.com/docs/how-to/set-up-https-certificates", "Official HTTPS instructions");
  for (const label of ["Copy Tailscale certificate command", "Copy certificate renewal command"]) {
    const button = dialog.getByRole("button", { name: label });
    const expected = await button.getAttribute("data-copy-text");
    await button.click();
    assert(await clipboard() === expected, `${label} clipboard`); clipboardChecks++;
  }
  await dialog.locator("[data-close-tailscale]").last().focus();
  await page.keyboard.press("Tab");
  assert(await dialog.locator("[data-close-tailscale]").first().evaluate(el => el === document.activeElement), "Modal traps forward focus");
  await page.keyboard.press("Shift+Tab");
  assert(await dialog.locator("[data-close-tailscale]").last().evaluate(el => el === document.activeElement), "Modal traps backward focus");
  await page.keyboard.press("Escape");
  assert(!await dialog.isVisible(), "Escape closes modal");
  assert(await setupButton.evaluate(el => el === document.activeElement), "Modal restores focus");
  await page.locator(".demo-sidebar [data-open-tailscale]").click();
  assert(await dialog.isVisible(), "Walkthrough also opens modal");
  await dialog.getByRole("button", { name: "Close Tailscale setup guide" }).click();
  await setupButton.click();
  await page.mouse.click(2, 2);
  assert(!await dialog.isVisible(), "Backdrop closes modal");

  // Every product has its own section: on both servers, on the Ops server, on the Agent servers.
  assert(JSON.stringify(await page.locator(".layer-head").evaluateAll(heads => heads.map(head => head.id))) === JSON.stringify(["layer-both", "layer-ops", "layer-agents"]), "Products grouped by server");
  assert(JSON.stringify(await page.locator(".product-section").evaluateAll(sections => sections.map(section => section.id.replace("interface-", "")))) === JSON.stringify(ids), "Products in layer order");
  for (const [id, name] of Object.entries(products)) {
    const panel = page.locator(`#interface-${id}`);
    assert(await panel.isVisible(), `${name} has its own visible section`);
    await page.locator(".product-jump-links").getByRole("link", { name, exact: true }).click();
    assert(new URL(page.url()).hash === `#interface-${id}`, `${name} product jump`);
    assert(await panel.locator(".product-alone p").textContent().then(t => t.length > 20), `${name} says how to use it on its own or in the suite`);
    assert(await panel.getByRole("link", { name: /Read the guide/ }).getAttribute("href").then(href => /^\/guides\/[a-z-]+\.md$/.test(href)), `${name} guide link`);
    if (id === "magnus") {
      const alone = await panel.locator(".product-alone").textContent();
      assert(alone.includes("Control API") && alone.includes("/fleet"), "Standalone Magnus distinguishes the API from HiveXUI");
    }
    if (id === "chattermost") {
      await panel.locator("summary").click();
      assert(await panel.locator(".interface-limit").innerText().then(t => t.includes("push proxy")), "ChatterMost explains how to enable mobile push");
    }
    if (id === "emberfold") {
      assert(await panel.locator(".screen-terminal pre").textContent().then(t => t.includes('"fits": true')), "Actual Emberfold CLI excerpt");
    } else if (id === "lucent") {
      assert(await panel.locator(".mode-step").count() === 4 && await panel.locator(".figure-card").textContent().then(t => t.includes("DRAWING") && t.includes("automatic-within-policy")), "Lucent's four modes, labelled as a drawing");
    } else if (id === "ardentstudio") {
      assert(await panel.locator(".studio-areas li").count() === 4 && await panel.locator(".figure-card").textContent().then(t => t.includes("DRAWING") && t.includes("Cognitive Lab")), "Studio's four areas, labelled as a drawing");
    } else {
      const image = panel.locator("img");
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(img => img.decode());
      assert(await image.evaluate(img => img.naturalWidth === 2880 && img.naturalHeight === 1800), `${name} capture decoded`);
      assert(await panel.locator(".capture-link").getAttribute("href") === await image.getAttribute("src"), `${name} opens full capture`);
    }
  }
  for (const [id, captures] of Object.entries({ magnus: ["fleet-overview", "fleet-map", "fleet-mission"], cindertrace: ["cindertrace-overview", "cindertrace-case"] })) {
    const panel = page.locator(`#interface-${id}`);
    for (const [i, file] of captures.entries()) {
      const button = panel.locator(`[data-capture="${i}"]`);
      await button.click();
      assert(await button.getAttribute("aria-pressed") === "true", `${id} capture selection`);
      const image = panel.locator("img");
      await image.evaluate(img => img.decode());
      assert(await image.getAttribute("src") === `/captures/${file}.webp`, `${id} capture image`);
      assert(await panel.locator(".capture-full-link").getAttribute("href") === `/captures/${file}.webp`, `${id} full capture link`);
    }
    await panel.locator('[data-capture="0"]').click();
  }
  assert(await page.locator("#interface-ardent").textContent().then(t => t.includes("Ardent is headless") && t.includes("does not include")), "Ardent runtime scope is accurate");
  assert(await page.locator("#interface-lucent").textContent().then(t => t.includes("acceptance ledger") && t.includes("Starts off")), "Lucent's maturity and default are stated");
  const security = page.locator("#interface-cindertrace");
  await security.locator("summary").click();
  assert(await security.getByRole("link", { name: /Try the disposable investigation lab/ }).isVisible(), "Cindertrace lab details retained");
  assert(await security.textContent().then(t => t.includes("not reached through a suite installation")), "Lab remains separate");
  await page.goto(new URL("/#security", page.url()).href);
  assert(await security.isVisible(), "Legacy security deep link");
  await page.goto(new URL("/#interface-hivemem", page.url()).href);
  await page.locator("#interface-hivemem").waitFor();
  assert(await page.locator("#interface-hivemem").evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= -5 && r.top < innerHeight; }), "Direct product URL scrolls to its section");

  let steps = 0;
  const walkthroughNames = ["Hive", "Magnus", "Ardent + Emberfold", "Lucent", "Embermend", "Cindertrace", "ChatterMost"];
  for (const name of walkthroughNames) {
    await walkthroughs.getByRole("tab", { name, exact: true }).click();
    const firstCode = page.locator("#demo-panel pre code");
    if (await firstCode.count()) {
      const firstCommand = await firstCode.textContent();
      await page.getByRole("button", { name: /^Copy command for/ }).click();
      assert(await clipboard() === firstCommand, `${name} walkthrough clipboard`); clipboardChecks++;
    }
    assert(await page.getByRole("button", { name: "← Previous" }).isDisabled(), `${name} initial boundary`);
    const count = await page.locator(".step-progress i").count();
    steps += count;
    for (let step = 2; step <= count; step++) {
      await page.getByRole("button", { name: "Next step →" }).click();
      assert(await page.locator(".step-head").textContent().then(t => t.includes(`STEP 0${step}`)), `${name} step ${step}`);
      if (name === "Magnus" && step === 2) {
        const retirement = page.locator('#demo-panel a[href="/guides/magnus.md#upgrade-to-magnus-5"]');
        assert(await retirement.isVisible(), "Magnus walkthrough links to dashboard retirement");
        const guide = await page.request.get(await retirement.evaluate(link => link.href));
        assert(guide.ok() && (await guide.text()).includes("## Upgrade to Magnus 5"), "Magnus retirement instructions are available");
      }
      assert(await page.locator("#demo-panel").evaluate(el => el === document.activeElement), `${name} step focus`);
    }
    assert(await page.getByRole("button", { name: "Next step →" }).isDisabled(), `${name} final boundary`);
    await page.getByRole("button", { name: "← Previous" }).click();
    assert(await page.locator(".step-head").textContent().then(t => t.includes(`STEP 0${count - 1}`)), `${name} previous step`);
  }
  await walkthroughs.getByRole("tab").first().focus();
  await page.keyboard.press("End");
  assert(await walkthroughs.getByRole("tab", { selected: true }).textContent().then(t => t.includes("ChatterMost")), "Walkthrough End key");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  assert(await walkthroughs.getByRole("tab", { selected: true }).textContent().then(t => t.includes("Magnus")), "Walkthrough arrow key");
  const brokenAnchors = await page.locator('a[href^="#"]').evaluateAll(links => links.filter(link => !document.getElementById(link.hash.slice(1))).map(link => link.hash));
  assert(!brokenAnchors.length, `Missing anchors: ${brokenAnchors}`);
  assert(await page.locator(".agent-guides a").count() === 14, "Fourteen Markdown guides, including Lucent and Ardent Project Studio");
  for (const link of await page.locator(".agent-guides a").all()) {
    const response = await page.request.get(new URL(await link.getAttribute("href"), page.url()).href);
    assert(response.ok() && (await response.text()).includes("## Source review"), "Guide response and provenance");
  }
  for (const path of ["/llms.txt", "/index.md", "/compatibility.md", "/llms-full.txt"]) {
    const response = await page.request.get(new URL(path, page.url()).href);
    assert(response.ok() && (await response.text()).startsWith("# Hive:Magnus"), `${path} documentation`);
  }
  const metadata = JSON.parse(await page.locator("#project-metadata").textContent());
  assert(metadata["@graph"].filter(item => item["@type"] === "SoftwareSourceCode").length === 17, "Seventeen source metadata entries: fourteen products plus HiveCommon, canvas-word and Proser");
  assert(await page.locator('link[rel="describedby"][href="/llms.txt"]').count(), "Agent discovery metadata");
  const deploymentNotes = page.locator("main > #deployment-notes:last-child");
  const homepage = await page.request.get(new URL("/", page.url()).href);
  assert(homepage.ok(), "Static homepage response");
  const homepageHtml = await homepage.text();
  for (const [heading, href] of [
    ["Chainguard Wolfi containers", "https://www.chainguard.dev/supply-chain-security-101/wolfi-overview"],
    ["Hermes Agent deployments", "https://hermesagent.com/"],
  ]) {
    const section = deploymentNotes.getByRole("region", { name: heading, exact: true });
    assert(await section.isVisible(), `${heading} at the bottom of the main page`);
    assert(await section.getByRole("link").getAttribute("href") === href, `${heading} official link`);
    assert(homepageHtml.includes(`>${heading}</h2>`) && homepageHtml.includes(`href="${href}"`), `${heading} and link in static HTML`);
  }
  assert(await page.locator('.ecosystem-links a').evaluateAll(links => links.map(link => link.href)).then(hasEcosystemLinks), "GitHub and npm footer links");
  const deceptiveFooterLinks = await page.locator('.ecosystem-links a').evaluateAll(links => links.map(link => { const url = new URL(link.href); return `https://example.com/?redirect=${encodeURIComponent(url.href)}`; }));
  assert(!hasEcosystemLinks(deceptiveFooterLinks), "Footer destinations require exact URL membership");
  await walkthroughs.getByRole("tab", { name: "ChatterMost", exact: true }).click();

  let accessibilityAudits = 0;
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    await page.mouse.move(0, 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Page overflow at ${width}px`);
    // One architecture figure at a time: the diagram from 960px, the stacked map below it.
    const diagram = await page.locator(".atlas-diagram").isVisible(), map = await page.locator(".atlas-map").isVisible();
    assert(diagram !== map && diagram === (width >= 960), `One architecture figure at ${width}px`);
    const shown = page.locator(diagram ? ".atlas-diagram .atlas-node" : ".atlas-map .atlas-node");
    assert(await shown.count() === ids.length, `Every product is in the architecture at ${width}px`);
    const overlaps = await shown.evaluateAll(nodes => nodes.flatMap((a, i) => nodes.slice(i + 1).filter(b => {
      const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
      return x.width > 0 && y.width > 0 && x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top;
    }).map(b => `${a.dataset.project} / ${b.dataset.project}`)));
    assert(!overlaps.length, `Architecture overlaps at ${width}px: ${overlaps}`);
    if (diagram) {
      // Text in the diagram must stay inside its box at this width.
      const spills = await page.locator(".atlas-diagram .atlas-node, .atlas-diagram .dg-fixed, .atlas-diagram .dg-pill").evaluateAll(groups => groups.filter(group => {
        const box = group.querySelector("rect").getBoundingClientRect();
        return [...group.querySelectorAll("text")].some(text => { const r = text.getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1; });
      }).map(group => group.textContent.trim().replace(/\s+/g, " ")));
      assert(!spills.length, `Diagram text outside its box at ${width}px: ${spills}`);
      const smallest = await page.locator(".atlas-diagram text").evaluateAll(texts => Math.min(...texts.map(text => text.getBoundingClientRect().height)));
      assert(smallest >= 10, `Diagram text is drawn too small at ${width}px: ${smallest}px tall`);
    } else {
      await page.locator('.atlas-map .atlas-node[data-project="lucent"]').click();
      assert(await page.locator("#atlas-detail h3").textContent() === "Lucent", `The stacked map selects a product at ${width}px`);
    }
    for (const modalOpen of [false, true]) {
      if (modalOpen) await setupButton.click();
      if (modalOpen) assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth), `Modal fits at ${width}px`);
      const violations = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })));
      accessibilityAudits++;
      assert(!violations.length, `Accessibility at ${width}px, modal ${modalOpen}: ${JSON.stringify(violations)}`);
      if (modalOpen) await page.keyboard.press("Escape");
    }
    const tinyText = await page.evaluate(() => [...document.querySelectorAll("body *")].filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 11).map(el => el.getAttribute("class") || el.tagName));
    assert(!tinyText.length, `Text below 11px at ${width}px: ${tinyText}`);
    for (const box of await page.locator(".hero .command").all()) assert(await box.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth), `The hero commands fit at ${width}px`);
  }
  assert(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior) === "auto", "Reduced motion");
  assert(!errors.length, `Page errors: ${errors}`);
  assert(!consoleErrors.length, `Console errors: ${consoleErrors}`);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await walkthroughs.getByRole("tab", { name: "Hive", exact: true }).click();
  await page.locator('.atlas-diagram .atlas-node[data-project="hive"]').click();
  await page.goto(new URL("/", page.url()).href);
  return { productSections: ids.length, atlasSelections: ids.length, walkthroughs: walkthroughNames.length, steps, clipboardChecks, installWays: 6, tailscaleModal: true, accessibilityAudits, accessibilityViolations: 0, agentGuides: 14, sourceCodeEntries: 17, viewportWidths: [1440, 1024, 768, 390, 320], pageErrors: errors.length, consoleErrors: consoleErrors.length };
}
