// En-tête commun sur les pages du radar et les fiches : menu dépliant sur téléphone, menu complet sur ordinateur.
// (Pages du cabinet : voir site.test.mjs.)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, lancer } from "./outils.mjs";

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

// Lien témoin : « Actualités », au premier niveau du menu
const PAGES = [["radar-des-dependances.html", "actualites.html"], ["comprendre-le-radar.html", "actualites.html"], ["technologies/vmware-vsphere-et-vcf.html", "../actualites.html"]];

for (const [chemin, cible] of PAGES) {
  test(`menu mobile : ${chemin}`, async () => {
    const contexte = await navigateur.newContext({ viewport: { width: 390, height: 800 } });
    const page = await contexte.newPage();
    try {
      await page.goto(BASE + chemin);
      const bouton = page.locator(".top .burger");
      const lien = page.locator(`#nav a.nl[href="${cible}"]`);
      assert.ok(await bouton.isVisible(), "bouton du menu invisible");
      assert.equal(await lien.isVisible(), false, "lien visible avant ouverture");
      await bouton.click();
      assert.equal(await bouton.getAttribute("aria-expanded"), "true");
      assert.ok(await lien.isVisible(), "lien invisible après ouverture");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "défilement horizontal");
      await page.keyboard.press("Escape");
      assert.equal(await bouton.getAttribute("aria-expanded"), "false");
    } finally { await contexte.close(); }
  });

  test(`menu ordinateur : ${chemin}, liens visibles, pas de bouton`, async () => {
    const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await contexte.newPage();
    try {
      await page.goto(BASE + chemin);
      assert.equal(await page.locator(".top .burger").isVisible(), false);
      assert.ok(await page.locator(`#nav a.nl[href="${cible}"]`).isVisible());
      assert.ok(await page.locator(".top a.btn", { hasText: "Explorer le radar" }).filter({ visible: true }).count() === 1);
    } finally { await contexte.close(); }
  });
}
