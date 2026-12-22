// Générateur des pages du cabinet (scripts/site.mjs) : gabarits communs, métadonnées, JSON-LD, actualités.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lirePage, racineDe, urlCanonique, remplir, faqDepuis, agendaAVenir, dateLongue, construire, gabaritsCommuns, pagesRadar } from "../../scripts/site.mjs";
import fs from "node:fs";

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("lirePage : métadonnées JSON en commentaire, puis contenu", () => {
  const p = lirePage("<!--\n{\"titre\": \"T\", \"description\": \"D\", \"fil\": []}\n-->\n<section>x</section>\n");
  assert.deepEqual(p.meta, { titre: "T", description: "D", fil: [] });
  assert.equal(p.contenu.trim(), "<section>x</section>");
  assert.throws(() => lirePage("<section>sans métadonnées</section>"), /métadonnées/);
});

test("racine relative et adresse canonique sur www", () => {
  assert.equal(racineDe("index.html"), "");
  assert.equal(racineDe("offres/plan-b.html"), "../");
  assert.equal(urlCanonique("index.html"), "https://www.weareoptio.fr/");
  assert.equal(urlCanonique("offres/index.html"), "https://www.weareoptio.fr/offres/");
  assert.equal(urlCanonique("offres/plan-b.html"), "https://www.weareoptio.fr/offres/plan-b.html");
});

test("remplir : remplace les emplacements, refuse un emplacement inconnu", () => {
  assert.equal(remplir("a {{x}} b {{y.z}}", { x: "1", "y.z": "2" }), "a 1 b 2");
  assert.throws(() => remplir("{{inconnu}}", {}), /inconnu/);
});

test("faqDepuis : questions et réponses visibles", () => {
  const f = faqDepuis('<div class="faq"><details><summary>Q1 ?</summary><p>R1 <a href="x">lien</a>.</p></details><details><summary>Q2 ?</summary><p>R2.</p></details></div>');
  assert.deepEqual(f, [{ q: "Q1 ?", r: "R1 lien." }, { q: "Q2 ?", r: "R2." }]);
});

test("agenda : seuls les événements pas encore terminés, dans l’ordre", () => {
  const a = [{ debut: "2027-01-30", fin: "2027-01-31" }, { debut: "2026-12-01", fin: "2026-12-02" }, { debut: "2026-12-09", fin: "2026-12-10" }];
  assert.deepEqual(agendaAVenir(a, "2026-12-10").map((e) => e.debut), ["2026-12-09", "2027-01-30"]);
  assert.equal(dateLongue("2026-12-02"), "2 décembre 2026");
});

test("construire : toutes les pages, gabarits communs, ligne éditoriale", () => {
  const pages = construire(RACINE, { jour: "2026-12-08" });
  const chemins = pages.map((p) => p.chemin).sort();
  for (const c of ["index.html", "methode.html", "manifeste.html", "contact.html", "actualites.html", "ressources.html", "mentions-legales.html", "offres/index.html", "offres/plan-b.html"]) assert.ok(chemins.includes(c), c);
  assert.ok(!chemins.includes("radar-des-dependances.html"), "le radar n’est pas généré ici");
  for (const { chemin, html } of pages) {
    assert.doesNotMatch(html, /\{\{[\w.]+\}\}/, chemin + " : emplacement non rempli");
    assert.doesNotMatch(html, /OptiO/, chemin + " : OptiO");
    assert.doesNotMatch(html, /[—–]/, chemin + " : tiret long");
    assert.doesNotMatch(html, /https:\/\/weareoptio\.fr/, chemin + " : domaine sans www");
    assert.doesNotMatch(html, /claude:search|artifact-thumbnail/, chemin);
    assert.match(html, /<header class="top">/, chemin);
    assert.match(html, /<footer class="foot">/, chemin);
    assert.match(html, /js\/mesure\.js/, chemin);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, chemin + " : un seul h1");
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const types = ld["@graph"].map((n) => n["@type"]);
    assert.ok(types.includes("ProfessionalService") && types.includes("WebSite"), chemin);
    const faq = ld["@graph"].find((n) => n["@type"] === "FAQPage");
    if (/<details>/.test(html)) {
      assert.ok(faq, chemin + " : FAQ sans JSON-LD");
      for (const q of faq.mainEntity) assert.ok(html.includes(q.name), chemin + " : question absente du texte");
    }
  }
  const plan = pages.find((p) => p.chemin === "offres/plan-b.html").html;
  assert.match(plan, /href="\.\.\/assets\/css\/charte\.css"/);
  assert.match(plan, /<link rel="canonical" href="https:\/\/www\.weareoptio\.fr\/offres\/plan-b\.html">/);
  assert.match(plan, /"@type": ?"BreadcrumbList"/);
});

test("construire : compteurs du radar, rendez-vous et actualités issus des données", () => {
  const pages = construire(RACINE, { jour: "2026-12-08" });
  const accueil = pages.find((p) => p.chemin === "index.html").html;
  assert.match(accueil, /href="https:\/\/cal\.com\/slemesle\/30min"/);
  assert.doesNotMatch(accueil, /\b117 technologies/);
  assert.match(accueil, /293 technologies|>293</);
  assert.equal((accueil.match(/<li data-theme-tag=/g) || []).length, 3, "trois actualités à l’accueil");
  const actus = pages.find((p) => p.chemin === "actualites.html").html;
  const nbActus = JSON.parse(fs.readFileSync(path.join(RACINE, "site/actualites.json"), "utf8")).actualites.length;
  assert.equal((actus.match(/<li data-theme-tag=/g) || []).length, nbActus, "toutes les actualités du JSON");
  assert.match(actus, /"@type": ?"ItemList"/);
  const tard = construire(RACINE, { jour: "2027-02-01" }).find((p) => p.chemin === "actualites.html").html;
  assert.doesNotMatch(tard, /FOSDEM 2027/, "événement passé retiré de l’agenda");
});

test("chaque page générée est dans le sitemap et ignorée par git", async () => {
  const fs = await import("node:fs");
  const sitemap = fs.readFileSync(path.join(RACINE, "sitemap.xml"), "utf8");
  const ignore = fs.readFileSync(path.join(RACINE, ".gitignore"), "utf8").split("\n");
  for (const { chemin } of construire(RACINE, { jour: "2026-12-08" })) {
    const url = urlCanonique(chemin);
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), "absent du sitemap : " + url);
    const dossier = chemin.includes("/") ? "/" + chemin.split("/")[0] + "/" : null;
    assert.ok(ignore.includes("/" + chemin) || (dossier && ignore.includes(dossier)), "absent de .gitignore : " + chemin);
  }
});

test("gabarits communs : liens relatifs à la page, page courante signalée", () => {
  const { entete, pied } = gabaritsCommuns(RACINE, "technologies/vmware.html");
  assert.match(entete, /<header class="top">/);
  assert.match(entete, /href="\.\.\/methode\.html"/);
  assert.match(pied, /href="\.\.\/mentions-legales\.html"/);
  assert.doesNotMatch(entete + pied, /\{\{[\w.]+\}\}/);
  const radar = gabaritsCommuns(RACINE, "radar-des-dependances.html").entete;
  assert.match(radar, /href="radar-des-dependances\.html" aria-current="page"/);
});

test("pages du radar : en-tête et pied communs à jour (node scripts/site.mjs)", () => {
  for (const chemin of ["radar-des-dependances.html", "comprendre-le-radar.html"]) {
    const html = fs.readFileSync(path.join(RACINE, chemin), "utf8");
    const attendu = pagesRadar(RACINE).find((p) => p.chemin === chemin).html;
    assert.equal(html, attendu, chemin + " : relancer node scripts/site.mjs");
    assert.match(html, /<!-- debut:entete --><a class="skip"/);
    assert.match(html, /<footer class="foot">/);
    assert.doesNotMatch(html, /class="entete"/);
  }
});

test("charte : pas de trait décoratif devant les sur-titres (il se lit comme un tiret long)", () => {
  for (const f of ["assets/css/charte.css", "assets/css/optio.css"]) {
    assert.doesNotMatch(fs.readFileSync(path.join(RACINE, f), "utf8"), /\.label::before/, f);
  }
});
