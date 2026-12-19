// Pages du cabinet générées par scripts/site.mjs : chargement, menu, mobile, liens internes, contraste, rendez-vous.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, erreurs, lancer, contrasteDe } from "./outils.mjs";

const PAGES = ["index.html", "offres/", "offres/strategie-de-resilience.html", "offres/diagnostic-irn.html", "offres/etude-des-dependances.html",
  "offres/plan-b.html", "offres/migration.html", "offres/support-de-production.html", "methode.html", "ressources.html",
  "actualites.html", "contact.html", "manifeste.html", "mentions-legales.html"];

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

// Le chargement de Plausible est neutralisé hors weareoptio.fr (js/mesure.js) ; Tally ne se charge qu’au clic.
async function ouvrir(chemin, options = {}) {
  const contexte = await navigateur.newContext(options);
  const page = await contexte.newPage();
  const errs = erreurs(page);
  const externes = [];
  page.on("request", (r) => { if (!r.url().startsWith(BASE)) externes.push(r.url()); });
  await page.goto(BASE + chemin);
  await page.evaluate(() => document.fonts.ready);
  return { page, errs, externes, fermer: () => contexte.close() };
}

for (const chemin of PAGES) {
  test(`${chemin} : sans erreur, sans requête externe, sans défilement horizontal à 390 px`, async () => {
    const { page, errs, externes, fermer } = await ouvrir(chemin, { viewport: { width: 390, height: 800 } });
    try {
      assert.deepEqual(errs, []);
      assert.deepEqual(externes, [], "requêtes vers des tiers au chargement");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "défilement horizontal");
      assert.equal(await page.locator("h1").count(), 1);
    } finally { await fermer(); }
  });
}

test("liens internes : toutes les cibles répondent, ancres comprises", async () => {
  const { page, fermer } = await ouvrir("index.html");
  try {
    const vus = new Set();
    for (const chemin of PAGES) {
      await page.goto(BASE + chemin);
      const liens = await page.$$eval("a[href]", (l) => l.map((a) => a.href).filter((h) => h.startsWith(location.origin)));
      for (const u of liens) {
        if (vus.has(u)) continue;
        vus.add(u);
        const [adresse, ancre] = u.split("#");
        const r = await page.request.get(adresse);
        assert.equal(r.status(), 200, chemin + " → " + u);
        if (ancre) assert.match(await r.text(), new RegExp(`id="${ancre}"`), chemin + " → ancre manquante " + u);
      }
    }
  } finally { await fermer(); }
});

test("rendez-vous : tous les boutons « Prendre rendez-vous » vont vers le créneau de 30 minutes", async () => {
  const { page, fermer } = await ouvrir("index.html");
  try {
    const cal = await page.evaluate(() => window.OPTIO_CONFIG.calLien);
    const liens = await page.getByRole("link", { name: "Prendre rendez-vous" }).evaluateAll((l) => l.map((a) => a.getAttribute("href")));
    assert.ok(liens.length >= 2);
    for (const h of liens) assert.equal(h, cal);
  } finally { await fermer(); }
});

test("menu mobile : le bouton déplie les rubriques, Échap les replie", async () => {
  const { page, fermer } = await ouvrir("offres/plan-b.html", { viewport: { width: 390, height: 800 } });
  try {
    const bouton = page.locator(".burger");
    const lien = page.locator('#nav a.nl[href="../actualites.html"]');
    assert.ok(await bouton.isVisible());
    assert.equal(await lien.isVisible(), false);
    await bouton.click();
    assert.equal(await bouton.getAttribute("aria-expanded"), "true");
    assert.ok(await lien.isVisible());
    await page.locator("#nav button.nl", { hasText: "Nos offres" }).click();
    assert.ok(await page.locator('#nav a[href="../offres/migration.html"]').isVisible());
    await page.locator("#nav button.nl", { hasText: "À propos" }).click();
    assert.ok(await page.locator('#nav a[href="../manifeste.html#equipe"]').isVisible());
    await page.keyboard.press("Escape");
    assert.equal(await bouton.getAttribute("aria-expanded"), "false");
  } finally { await fermer(); }
});

test("menu ordinateur : sous-menu au clic, page courante signalée", async () => {
  const { page, fermer } = await ouvrir("methode.html", { viewport: { width: 1280, height: 900 } });
  try {
    assert.equal(await page.locator(".burger").isVisible(), false);
    // Premier niveau : Nos offres, Ressources, Actualités, À propos (la méthode et le manifeste sont dans les sous-menus)
    assert.deepEqual(await page.locator("#nav > li > .nl").allTextContents(), ["Nos offres", "Ressources", "Actualités", "À propos"]);
    const apropos = page.locator("#nav button.nl", { hasText: "À propos" });
    await apropos.click();
    assert.equal(await page.locator('#nav .menu.simple a[aria-current="page"]').first().getAttribute("href"), "methode.html");
    assert.deepEqual(await page.locator("#nav .menu.droite a").evaluateAll((l) => l.map((a) => a.getAttribute("href"))), ["methode.html", "manifeste.html", "manifeste.html#equipe", "contact.html#collectif"]);
    await page.keyboard.press("Escape");
    const offres = page.locator("#nav button.nl", { hasText: "Nos offres" });
    await offres.click();
    assert.equal(await offres.getAttribute("aria-expanded"), "true");
    assert.ok(await page.locator('#nav a[href="offres/plan-b.html"]').isVisible());
  } finally { await fermer(); }
});

test("menu au clavier : Tab jusqu’à « À propos », Entrée ouvre, Tab parcourt, Échap ferme", async () => {
  const { page, fermer } = await ouvrir("index.html", { viewport: { width: 1280, height: 900 } });
  try {
    const apropos = page.locator("#nav button.nl", { hasText: "À propos" });
    for (let i = 0; i < 12 && !(await apropos.evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press("Tab");
    assert.ok(await apropos.evaluate((b) => b === document.activeElement), "« À propos » atteint au clavier");
    await page.keyboard.press("Enter");
    assert.equal(await apropos.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("href")), "methode.html");
    await page.keyboard.press("Escape");
    assert.equal(await apropos.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("#nav .menu.droite").isVisible(), false);
  } finally { await fermer(); }
});

test("contraste AA du texte courant sur les pages principales", async () => {
  for (const chemin of ["index.html", "offres/plan-b.html", "actualites.html", "contact.html"]) {
    const { page, fermer } = await ouvrir(chemin, { viewport: { width: 1280, height: 900 } });
    try {
      const faibles = await page.$$eval("main p, main li, main h1, main h2, main h3, main a, main span, footer a, footer p, footer span", (els, f) => {
        const c = new Function("return " + f)();
        return els.filter((e) => e.offsetParent && e.textContent.trim() && getComputedStyle(e).visibility !== "hidden")
          .map((e) => { const s = getComputedStyle(e); const grand = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700); return { t: e.textContent.trim().slice(0, 40), r: c(e), min: grand ? 3 : 4.5 }; })
          .filter((x) => x.r < x.min);
      }, contrasteDe.toString());
      assert.deepEqual(faibles, [], chemin);
    } finally { await fermer(); }
  }
});

test("formulaire Tally : rien n’est chargé avant l’accord du visiteur", async () => {
  const { page, externes, fermer } = await ouvrir("contact.html");
  try {
    assert.equal(await page.locator("iframe").count(), 0);
    assert.ok(!externes.some((u) => /tally/.test(u)));
    await page.route("https://tally.so/**", (r) => r.fulfill({ body: "<p>formulaire</p>", contentType: "text/html" }));
    await page.getByRole("button", { name: "Afficher le formulaire" }).first().click();
    assert.equal(await page.locator('iframe[src^="https://tally.so/embed/"]').count(), 1);
  } finally { await fermer(); }
});

test("menu ordinateur : survol, puis la souris descend dans le sous-menu sans qu’il se referme", async () => {
  for (const chemin of ["index.html", "radar-des-dependances.html", "radar.html"]) {
    const { page, fermer } = await ouvrir(chemin, { viewport: { width: 1280, height: 900 }, hasTouch: false });
    try {
      for (const nom of ["Nos offres", "Ressources"]) {
        const bouton = page.locator("#nav button.nl", { hasText: nom });
        const b = await bouton.boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
        const menu = page.locator("#nav li.has-menu").filter({ has: page.locator("button.nl", { hasText: nom }) }).locator(".menu");
        assert.ok(await menu.isVisible(), chemin + " : " + nom + " ne s’ouvre pas au survol");
        const lien = menu.locator("a").first();
        const l = await lien.boundingBox();
        // trajet vertical depuis le bouton jusqu’au premier lien, par petits pas
        await page.mouse.move(b.x + b.width / 2, l.y + l.height / 2, { steps: 25 });
        await page.mouse.move(l.x + 20, l.y + l.height / 2, { steps: 10 });
        assert.ok(await menu.isVisible(), chemin + " : " + nom + " se referme en allant vers ses liens");
        await page.mouse.move(5, 600, { steps: 5 });
      }
    } finally { await fermer(); }
  }
});

test("accueil : les boutons du haut de page sont visibles sans défiler, sur ordinateur et téléphone", async () => {
  for (const [w, h] of [[1920, 1080], [1536, 864], [1440, 900], [1366, 768], [1280, 720], [1024, 768], [768, 1024], [430, 932], [390, 844], [375, 667]]) {
    const { page, fermer } = await ouvrir("index.html", { viewport: { width: w, height: h } });
    try {
      // très petit téléphone (hauteur < 700 px) : les deux cartes empilées ne tiennent pas, on exige seulement que la première commence à l’écran
      const petit = h < 700;
      const bas = await page.evaluate((petit) => petit ? document.querySelector(".hero .panel").getBoundingClientRect().top + 40 : document.querySelector(".hero .actions").getBoundingClientRect().bottom, petit);
      assert.ok(bas <= h, `${w}×${h} : ${petit ? "première carte" : "boutons"} à ${Math.round(bas)} px, sous le bas de l’écran`);
    } finally { await fermer(); }
  }
});
