// Page du manifeste (générée depuis site/pages/manifeste.html) : contenu des fondateurs, équipe, maillage.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BASE, erreurs, lancer } from "./outils.mjs";

const lire = (f) => fs.readFileSync(new URL("../../" + f, import.meta.url), "utf8");
let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

test("manifeste : convictions, engagements, équipe et signature", async () => {
  const page = await navigateur.newPage();
  const errs = erreurs(page);
  await page.goto(BASE + "manifeste.html");
  assert.match(await page.title(), /\| Optio$/);
  assert.match(await page.locator("h1").innerText(), /diversifié et ouvert/);
  const texte = await page.locator("main").innerText();
  const texteNormal = texte.replace(/[\u00a0\u202f]/g, " ");
  for (const s of ["La dépendance n’est pas une faute", "Reverser 1 % de nos revenus", "La souveraineté de façade", "Séven", "Eric", "Nicolas"]) assert.ok(texteNormal.includes(s), s);
  assert.doesNotMatch(texte, /exFabrica|NumSpot/i);
  assert.equal(await page.locator("#equipe .member").count(), 3);
  assert.deepEqual(errs, []);
  await page.close();
});

test("manifeste : sitemap, déploiement et liens depuis l’accueil", async () => {
  assert.match(lire("sitemap.xml"), /<loc>https:\/\/www\.weareoptio\.fr\/manifeste\.html<\/loc>/);
  assert.match(lire(".github/workflows/pages.yml"), /cp \*\.html /);
  assert.match(lire("Containerfile"), /COPY \*\.html /);
  const page = await navigateur.newPage();
  await page.goto(BASE + "index.html");
  assert.ok(await page.locator('header a[href="manifeste.html"]').count() >= 1);
  assert.ok(await page.locator('footer a[href="manifeste.html"]').count() >= 1);
  await page.close();
});
