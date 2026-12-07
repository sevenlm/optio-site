// Page du manifeste : contenu, ligne éditoriale, référencement, maillage, mobile.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BASE, erreurs, lancer } from "./outils.mjs";

const lire = (f) => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8");
let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

test("manifeste : contenu, ligne éditoriale et référencement", async () => {
  const page = await navigateur.newPage();
  const errs = erreurs(page);
  await page.goto(BASE + "manifeste.html");
  assert.equal(await page.title(), "Manifeste | Optio");
  assert.equal(await page.locator("h1").count(), 1);
  assert.match(await page.locator("h1").innerText(), /diversifié et ouvert/);
  assert.equal(await page.locator(".convictions > li").count(), 9);
  assert.equal(await page.locator(".engagement").count(), 12);
  const html = lire("manifeste.html");
  assert.doesNotMatch(html, /OptiO/);
  assert.doesNotMatch(html, /[—–]/);
  assert.doesNotMatch(html, /fonts\.googleapis/);
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.weareoptio\.fr\/manifeste\.html">/);
  assert.match(html, /<script src="js\/mesure\.js"><\/script>/);
  assert.deepEqual(errs, []);
  await page.close();
});

test("manifeste : liens internes valides, présent dans le sitemap, le déploiement et l’accueil", async () => {
  const page = await navigateur.newPage();
  await page.goto(BASE + "manifeste.html");
  const liens = await page.$$eval("a[href]", (l) => [...new Set(l.map((a) => a.href).filter((h) => h.startsWith(location.origin)))]);
  for (const u of liens) {
    const r = await page.request.get(u.split("#")[0]);
    assert.equal(r.status(), 200, u);
  }
  assert.match(lire("sitemap.xml"), /<loc>https:\/\/www\.weareoptio\.fr\/manifeste\.html<\/loc>/);
  assert.match(lire(".github/workflows/pages.yml"), /cp [^\n]*manifeste\.html/);
  assert.match(lire("Containerfile"), /COPY [^\n]*manifeste\.html/);
  await page.goto(BASE + "index.html");
  assert.ok(await page.locator('footer a[href="manifeste.html"]').count() >= 1);
  await page.close();
});

test("manifeste : pas de défilement horizontal à 390 px", async () => {
  const page = await navigateur.newPage({ viewport: { width: 390, height: 800 } });
  await page.goto(BASE + "manifeste.html");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  await page.close();
});
