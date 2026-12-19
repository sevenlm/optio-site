// Landing du radar (radar-des-dependances.html) et page de référence (comprendre-le-radar.html) :
// structure, actions, contribution,
// compteurs lus dans data/*.json (avec repli), ancres sous l’en-tête collant, mobile, mode sombre.
// Prérequis : python3 -m http.server 8765 à la racine du dépôt (voir outils.mjs).
// Captures (img/radar/*) : générées par scripts/captures.mjs, vérifiées par les tests « images ».
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { BASE, lireJeton, contrasteDe, lancer } from "./outils.mjs";
const SELECTION = createRequire(import.meta.url)("../../js/selection.js");

const PAGE = "radar-des-dependances.html", REF = "comprendre-le-radar.html";
const CAL = "https://cal.com/slemesle/30min";
const lireJson = (nom) => JSON.parse(readFileSync(new URL("../../data/" + nom + ".json", import.meta.url), "utf8"));

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

// Erreurs JavaScript de la page ; les ressources absentes (images de la Tâche 3, données
// coupées volontairement) ne sont pas des erreurs de script.
function erreursJs(page) {
  const liste = [];
  page.on("pageerror", (e) => liste.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) liste.push(m.text());
  });
  return liste;
}

async function ouvrirAccueil(options = {}, preparer, chemin = PAGE) {
  const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  const page = await contexte.newPage();
  const errs = erreursJs(page);
  if (preparer) await preparer(page);
  await page.goto(BASE + chemin);
  await page.waitForLoadState("networkidle");
  return { contexte, page, errs };
}

// Rapport de contraste WCAG entre la couleur du texte et le fond du plus proche ancêtre opaque.

test("structure : un h1, sections dans l’ordre, images", async () => {
  const { contexte, page, errs } = await ouvrirAccueil();
  try {
    assert.deepEqual(await page.$$eval("h1", (l) => l.map((h) => h.textContent.trim())), ["Vos fournisseurs IT changent les règles. Soyez prêts."]);
    const ordre = ["risques", "decouvrir", "rapport", "fonctionnement", "apres", "demarche", "optio", "loin", "faq", "partenaires"];
    assert.deepEqual(await page.$$eval("section[id]", (l) => l.map((s) => s.id)), ordre);
    for (const id of ["img-radar", "img-rapport-garde", "img-rapport-synthese", "img-rapport-leviers"]) {
      const im = await page.$eval("#" + id, (i) => ({ tag: i.tagName, src: i.getAttribute("src"), alt: i.getAttribute("alt") }));
      assert.equal(im.tag, "IMG", id);
      assert.match(im.src, /^img\/radar\/[a-z-]+\.jpg$/, id);
      assert.ok(im.alt.trim().length > 10, id);
    }
    // ni « gratuit » ni « prototype » dans le texte visible ; la gratuité n’apparaît qu’en FAQ (« sans frais »)
    const texte = await page.evaluate(() => document.body.innerText);
    assert.doesNotMatch(texte, /gratuit|prototype/i);
    assert.match(await page.textContent("#faq"), /sans frais/);
    // l’équipe : trois prénoms, aucun nom d’entreprise tierce lié
    assert.deepEqual(await page.$$eval("#optio h3", (l) => l.map((h) => h.textContent.trim())), ["Séven", "Eric", "Nicolas"]);
    assert.equal(await page.locator("#optio a").count(), 0);
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
});

test("page de référence : notions, repères du contenu généré, glossaire, images", async () => {
  const { contexte, page, errs } = await ouvrirAccueil({}, null, REF);
  try {
    assert.equal(await page.locator("h1").count(), 1);
    assert.deepEqual(await page.$$eval("section[id]", (l) => l.map((s) => s.id)), ["comprendre", "urgentes", "exemples", "glossaire", "contribuer"]);
    const titres = await page.$$eval("#comprendre h3, #comprendre dt", (l) => l.map((x) => x.textContent.toLowerCase()));
    for (const terme of ["tendance", "technologie", "mécanisme", "levier", "matrice"]) assert.ok(titres.some((t) => t.includes(terme)), terme);
    const html = await page.content();
    assert.match(html, /<section[^>]*id="urgentes"[\s\S]*<!-- debut:urgentes -->[\s\S]*<!-- fin:urgentes -->[\s\S]*<section[^>]*id="exemples"/);
    assert.match(html, /<section[^>]*id="exemples"[\s\S]*<!-- debut:exemples -->[\s\S]*<!-- fin:exemples -->[\s\S]*<section[^>]*id="glossaire"/);
    for (const id of ["img-technologies", "img-mecanismes", "img-leviers"]) assert.equal(await page.locator("#" + id).count(), 1, id);
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /gratuit|prototype/i);
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
});

test("actions : « Explorer le radar » vers radar.html, rapport d’exemple, rendez-vous de 30 minutes", async () => {
  const { contexte, page, errs } = await ouvrirAccueil();
  try {
    const liens = await page.$$eval("a", (l) => l.filter((a) => a.textContent.trim() === "Explorer le radar")
      .map((a) => ({ href: a.getAttribute("href"), zone: a.closest("header") ? "entete" : a.closest(".hero") ? "accroche" : a.closest(".final") ? "final" : a.closest("#rapport") ? "rapport" : "autre" })));
    for (const l of liens) assert.equal(l.href, "radar.html");
    for (const zone of ["entete", "rapport", "final"]) assert.ok(liens.some((l) => l.zone === zone), "« Explorer le radar » absent : " + zone);
    // accroche : deux entrées (coûts, conformité) vers radar.html, l’exploration libre en lien secondaire
    const accroche = await page.$$eval(".hero a[href='radar.html']", (l) => l.map((a) => [a.textContent.replace(/\s+/g, " ").trim(), a.className]));
    assert.deepEqual(accroche.map((a) => a[0].replace(/\d+/, "N")), ["Commencer par mes fournisseurs", "Construire mon registre", "Ou explorez librement les N technologies"]);
    assert.match(accroche[2][1], /\bbtn-2\b/);
    const exemple = await page.$$eval("a", (l) => l.filter((a) => a.textContent.trim() === "Voir un rapport d’exemple").map((a) => a.getAttribute("href")));
    assert.deepEqual(exemple, ["#rapport"]);
    const boutons = await page.$$eval("#rapport .actions a", (l) => l.map((a) => [a.textContent.trim(), a.className]));
    assert.deepEqual(boutons.map((b) => b[0]), ["Ouvrir le rapport d’exemple", "Explorer le radar"]);
    assert.match(boutons[0][1], /\bbtn-sun\b/);
    const rapport = await page.$$eval("#rapport a[href^='radar.html?rapport=1&r=']", (l) => l.map((a) => a.getAttribute("href")));
    assert.equal(rapport.length, 1);
    assert.deepEqual(lireJeton(new URL(rapport[0], BASE).searchParams.get("r")), {
      tendances: ["fin-des-licences-perpetuelles", "dependance-cognitive-a-lassistant-ia", "penurie-de-competences-cyber-face-a-nis2"],
      technologies: ["vmware-vsphere-et-vcf", "oracle-database", "microsoft-365", "github-copilot"],
      date: "2026-11-25",
    });
    // rendez-vous : haut de page, « Après le radar » et appel final, tous vers l’événement de 30 minutes
    const cal = await page.$$eval("main a[href*='cal.com']", (l) => l.map((a) => [a.getAttribute("href"), a.closest("section").id || a.closest("section").className]));
    assert.ok(cal.length >= 3, JSON.stringify(cal));
    for (const [h] of cal) assert.equal(h, CAL);
    assert.match(await page.textContent("#apres"), /ni un audit ni un diagnostic/);
    assert.equal(await page.evaluate(() => window.OPTIO_CONFIG.calLien), CAL);
    // page de référence accessible depuis la landing
    assert.ok(await page.locator("a[href='comprendre-le-radar.html']").count() >= 2);
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
});

test("contribuer : quatre objets préremplis sur la page de référence, contact dans la FAQ et le pied de la landing", async () => {
  let { contexte, page, errs } = await ouvrirAccueil({}, null, REF);
  try {
    const objets = await page.$$eval("#contribuer a[href^='mailto:contact@stratwise.fr?subject=']",
      (l) => l.map((a) => decodeURIComponent(a.getAttribute("href").split("subject=")[1])));
    assert.deepEqual(objets.sort(), ["Radar : proposer une tendance", "Radar : signaler une erreur ou une source",
      "Radar : proposer une technologie ou une alternative", "Radar : relecture d’expert"].sort());
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
  ({ contexte, page, errs } = await ouvrirAccueil());
  try {
    assert.ok(await page.locator("#faq a[href^='mailto:contact@stratwise.fr']").count() >= 1, "FAQ sans contact");
    assert.ok(await page.locator("footer a[href^='mailto:contact@stratwise.fr']").count() >= 1, "pied sans contact");
  } finally { await contexte.close(); }
});

const NOMS = ["tendances", "technologies", "mecanismes", "leviers"];
const lireCompteurs = (page) => page.$$eval("[data-compteur]", (l) => l.map((x) => [x.dataset.compteur, x.textContent.trim()]));

test("compteurs : valeurs lues dans data/*.json", async () => {
  for (const chemin of [PAGE, REF]) {
  const { contexte, page, errs } = await ouvrirAccueil({}, null, chemin);
  try {
    const attendus = Object.fromEntries(NOMS.map((n) => [n, String(lireJson(n).length)]));
    await page.waitForFunction((a) => [...document.querySelectorAll("[data-compteur]")]
      .every((x) => x.textContent.trim() === a[x.dataset.compteur]), attendus);
    const valeurs = await lireCompteurs(page);
    if (chemin === PAGE) for (const n of NOMS) assert.ok(valeurs.some(([k]) => k === n), "compteur absent : " + n);
    for (const [k, v] of valeurs) assert.equal(v, attendus[k], k);
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
  }
});

test("compteurs : suivent les données sans relancer quoi que ce soit (liste de 7 tendances simulée)", async () => {
  const { contexte, page, errs } = await ouvrirAccueil({}, (p) => p.route("**/data/tendances.json",
    (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(Array.from({ length: 7 }, (_, i) => ({ id: "t" + i }))) })));
  try {
    await page.waitForFunction(() => [...document.querySelectorAll("[data-compteur=tendances]")].every((x) => x.textContent === "7"), null, { timeout: 5000 });
    assert.equal(await page.textContent("[data-compteur=technologies]"), String(lireJson("technologies").length));
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
});

test("compteurs : données injoignables,valeurs écrites dans la page et aucune erreur", async () => {
  const brut = readFileSync(new URL("../../" + PAGE, import.meta.url), "utf8");
  const ecrits = [...brut.matchAll(/data-compteur="([a-z]+)">([^<]*)</g)].map((m) => [m[1], m[2].trim()]);
  assert.ok(ecrits.length >= 4);
  for (const [k, v] of ecrits) assert.ok(NOMS.includes(k) && /^\d+$/.test(v), k + "=" + v);
  const { contexte, page, errs } = await ouvrirAccueil({}, (p) => p.route("**/data/*.json", (r) => r.abort()));
  try {
    assert.deepEqual(await lireCompteurs(page), ecrits);
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
});

test("compteurs : espace insécable entre le nombre et son nom (pas de « 53 » seul en fin de ligne)", async () => {
  const { contexte, page, errs } = await ouvrirAccueil();
  try {
    const suites = await page.$$eval("[data-compteur]", (l) => l.map((x) => [x.dataset.compteur, x.nextSibling && x.nextSibling.nodeType === 3 ? x.nextSibling.textContent.slice(0, 12) : null]));
    assert.ok(suites.length >= 4);
    for (const [k, t] of suites) assert.match(t || "", /^[\u00A0\u202F]\S/, k + " suivi de " + JSON.stringify(t));
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
});

test("risques : la dérive et le choc, chacun avec sa source datée", async () => {
  const { contexte, page } = await ouvrirAccueil();
  try {
    const blocs = await page.$$eval("#risques .risques > div", (l) => l.map((d) => [d.querySelector("h3").textContent.trim(), (d.querySelector(".source") || {}).textContent || ""]));
    assert.deepEqual(blocs.map((b) => b[0]).slice(0, 2), ["La dérive", "Le choc"]);
    for (const [, src] of blocs.slice(0, 2)) assert.match(src, /20\d\d/);
  } finally { await contexte.close(); }
});

test("matrice : la zone en surbrillance suit les lignes de la grille", async () => {
  const { contexte, page } = await ouvrirAccueil({}, null, REF);
  try {
    const m = await page.$eval("#comprendre .notion.large svg", (svg) => {
      const z = svg.querySelector(".svg-zone"), cadre = svg.querySelector(".svg-trait rect");
      const n = (e, a) => +e.getAttribute(a);
      const xs = [n(cadre, "x"), n(cadre, "x") + n(cadre, "width"), ...[...svg.querySelectorAll(".svg-trait line")].filter((l) => n(l, "x1") === n(l, "x2")).map((l) => n(l, "x1"))];
      const ys = [n(cadre, "y"), n(cadre, "y") + n(cadre, "height"), ...[...svg.querySelectorAll(".svg-trait line")].filter((l) => n(l, "y1") === n(l, "y2")).map((l) => n(l, "y1"))];
      return { x: n(z, "x"), y: n(z, "y"), x2: n(z, "x") + n(z, "width"), y2: n(z, "y") + n(z, "height"), xs, ys };
    });
    for (const k of ["x", "x2"]) assert.ok(m.xs.includes(m[k]), k + "=" + m[k] + " hors grille " + JSON.stringify(m.xs));
    for (const k of ["y", "y2"]) assert.ok(m.ys.includes(m[k]), k + "=" + m[k] + " hors grille " + JSON.stringify(m.ys));
  } finally { await contexte.close(); }
});

test("mobile 390 px : tendances urgentes et exemples en liste dense, texte gardé dans la page", async () => {
  const masques = ["#urgentes .carte-gen > p:not(.axe-gen)", "#exemples .carte-gen > .axe-gen"];
  const etat = (page) => page.evaluate((sels) => sels.map((s) => [...document.querySelectorAll(s)].map((e) => [getComputedStyle(e).display, e.textContent.trim().length])), masques);
  let { contexte, page } = await ouvrirAccueil({}, null, REF);
  try {
    for (const liste of await etat(page)) {
      assert.ok(liste.length >= 9, JSON.stringify(liste));
      for (const [d] of liste) assert.notEqual(d, "none", "masqué sur ordinateur");
    }
  } finally { await contexte.close(); }
  ({ contexte, page } = await ouvrirAccueil({ viewport: { width: 390, height: 844 } }, null, REF));
  try {
    for (const liste of await etat(page)) for (const [d, n] of liste) { assert.equal(d, "none"); assert.ok(n > 0, "texte retiré du HTML"); }
    // titres et liens toujours visibles
    for (const s of ["#urgentes .carte-gen h3 a", "#exemples .carte-gen h4 a"]) assert.ok(await page.locator(s).first().isVisible(), s);
  } finally { await contexte.close(); }
});

test("ancres : le titre de la section atteinte reste sous l’en-tête collant", async () => {
  for (const [chemin, ids] of [[PAGE, ["faq", "rapport", "apres"]], [REF, ["comprendre", "glossaire"]]]) {
    const { contexte, page, errs } = await ouvrirAccueil({ reducedMotion: "reduce" }, null, chemin);
    try {
      for (const id of ids) {
        await page.evaluate((h) => { location.hash = h; }, "#" + id);
        await page.waitForFunction((i) => {
          const t = document.querySelector("#" + i + " h2").getBoundingClientRect().top;
          const s = document.getElementById(i).getBoundingClientRect().top;
          const e = document.querySelector("header").getBoundingClientRect().bottom;
          return t >= e && s >= e - 1 && t < innerHeight;
        }, id, { timeout: 4000 });
      }
      assert.deepEqual(errs, []);
    } finally { await contexte.close(); }
  }
});

test("mobile 390 px : pas de débordement, « Explorer le radar » visible dans l’en-tête", async () => {
  for (const chemin of [PAGE, REF]) for (const colorScheme of ["light", "dark"]) {
    const { contexte, page, errs } = await ouvrirAccueil({ viewport: { width: 390, height: 844 }, colorScheme }, null, chemin);
    try {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, chemin + " : débordement horizontal");
      assert.ok(await page.locator("header a", { hasText: "Explorer le radar" }).filter({ visible: true }).count() >= 1, chemin + " : « Explorer le radar » invisible dans l’en-tête");
      assert.deepEqual(errs, []);
    } finally { await contexte.close(); }
  }
});

test("contrastes AA en clair et en sombre : textes de section et boutons", async () => {
  for (const chemin of [PAGE, REF]) for (const colorScheme of ["dark", "light"]) {
    const { contexte, page, errs } = await ouvrirAccueil({ colorScheme }, null, chemin);
    try {
      const autres = await page.$$eval("main p, main li, main dd, main summary, main h3, .btn, .btn-2, footer p, footer a", (l, f) => {
        const c = new Function("return " + f)();
        return l.filter((x) => x.offsetParent !== null && x.textContent.trim()).map((x) => [x.tagName + "." + x.className + " « " + x.textContent.trim().slice(0, 30) + " »", c(x)]);
      }, contrasteDe.toString());
      assert.ok(autres.length > 20);
      for (const [t, r] of autres) assert.ok(r >= 4.5, chemin + " " + colorScheme + " " + t + " : " + r.toFixed(2));
      assert.deepEqual(errs, []);
    } finally { await contexte.close(); }
  }
});

test("images : chargées, dimensionnées, priorités, image de partage 1200 × 630, JPEG < 250 Ko", async () => {
  for (const [chemin, min] of [[PAGE, 4], [REF, 3]]) {
  const { contexte, page, errs } = await ouvrirAccueil({}, null, chemin);
  try {
    const ids = await page.$$eval("img", (l) => l.map((i) => i.id));
    assert.ok(ids.length >= min, JSON.stringify(ids));
    for (const id of ids) {
      const im = page.locator("#" + id);
      await im.scrollIntoViewIfNeeded();
      await page.waitForFunction((i) => { const e = document.getElementById(i); return e.complete; }, id);
      const d = await im.evaluate((i) => ({ nw: i.naturalWidth, nh: i.naturalHeight, w: i.getAttribute("width"), h: i.getAttribute("height"),
        alt: (i.getAttribute("alt") || "").trim(), prio: i.getAttribute("fetchpriority"), lazy: i.getAttribute("loading"), hero: !!i.closest(".hero") }));
      assert.ok(d.nw > 0, id + " ne se charge pas");
      assert.ok(d.alt.length > 0, id + " sans alt");
      assert.equal(+d.w, d.nw, id + " : width ≠ largeur réelle");
      assert.equal(+d.h, d.nh, id + " : height ≠ hauteur réelle");
      if (d.hero) { assert.equal(d.prio, "high", id); assert.notEqual(d.lazy, "lazy", id); }
      else assert.equal(d.lazy, "lazy", id);
    }
    assert.equal(await page.locator(".hero img[fetchpriority='high']").count(), chemin === PAGE ? 1 : 0);
    // image de partage : en-tête PNG (IHDR) 1200 × 630
    const png = readFileSync(new URL("../../img/radar/partage.png", import.meta.url));
    assert.equal(png.toString("latin1", 1, 4), "PNG");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    // capture des leviers : la fiche seule, sans le voile sombre de la fenêtre modale (coins clairs)
    const coins = chemin !== REF ? [255] : await page.evaluate(async () => {
      const i = new Image(); i.src = "img/radar/leviers.jpg"; await i.decode();
      const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight;
      const x = c.getContext("2d"); x.drawImage(i, 0, 0);
      return [[2, 2], [c.width - 3, 2], [2, c.height - 3], [c.width - 3, c.height - 3]].map(([a, b]) => { const d = x.getImageData(a, b, 1, 1).data; return (d[0] + d[1] + d[2]) / 3; });
    });
    for (const l of coins) assert.ok(l > 200, "leviers.jpg : coin sombre (voile ?) " + JSON.stringify(coins));
    const dossier = new URL("../../img/radar/", import.meta.url);
    const jpegs = readdirSync(dossier).filter((f) => f.endsWith(".jpg"));
    assert.ok(jpegs.length >= 7, JSON.stringify(jpegs));
    for (const f of jpegs) {
      const ko = statSync(new URL(f, dossier)).size / 1024;
      assert.ok(ko < 250, f + " : " + ko.toFixed(0) + " Ko");
    }
    assert.deepEqual(errs, []);
  } finally { await contexte.close(); }
  }
});

test("images : le lien du rapport d’exemple utilise la sélection des captures", async () => {
  const { SELECTION_EXEMPLE, pagePartage } = await import("../../scripts/captures.mjs");
  // image de partage : l’adresse du site, sans chemin
  const partage = pagePartage();
  assert.match(partage, />www\.weareoptio\.fr</);
  assert.doesNotMatch(partage, /weareoptio\.fr\//);
  const { contexte, page } = await ouvrirAccueil();
  try {
    const href = await page.$eval("#rapport a[href^='radar.html?rapport=1&r=']", (a) => a.getAttribute("href"));
    assert.equal(href, SELECTION.urlRapport("radar.html", SELECTION_EXEMPLE));
  } finally { await contexte.close(); }
});

test("sobriété : sans étiquettes ni cartes arrondies", async () => {
  for (const [chemin, sels] of [[PAGE, [".risques > div", ".grille2 > div", ".frise3 li", ".apres > div", ".equipe > div", ".apercu li"]], [REF, [".notion", ".carte-gen", ".contribs li"]]]) {
    const { contexte, page, errs } = await ouvrirAccueil({}, null, chemin);
    try {
      assert.equal(await page.locator("main p.sur").count(), 0);
      for (const sel of sels) {
        const st = await page.$eval(sel, (e) => { const s = getComputedStyle(e); return [s.borderTopLeftRadius, s.boxShadow]; });
        assert.deepEqual(st, ["0px", "none"], chemin + " " + sel);
      }
      assert.deepEqual(errs, []);
    } finally { await contexte.close(); }
  }
});
