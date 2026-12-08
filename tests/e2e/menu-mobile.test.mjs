// Menu de l’en-tête sur téléphone : un bouton « Menu » déplie les liens masqués (accueil et page du radar).
// Prérequis : python3 -m http.server 8765 à la racine du dépôt (voir outils.mjs).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, lancer } from "./outils.mjs";

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

const PAGES = [["index.html", "radar-des-dependances.html"], ["index.html", "manifeste.html"], ["radar-des-dependances.html", "#apres"], ["comprendre-le-radar.html", "#glossaire"]];

for (const [chemin, cible] of PAGES) {
  test(`menu mobile : ${chemin} → ${cible}`, async () => {
    const contexte = await navigateur.newContext({ viewport: { width: 390, height: 800 } });
    const page = await contexte.newPage();
    try {
      await page.goto(BASE + chemin);
      const bouton = page.locator(".entete .menu-btn");
      const lien = page.locator(`.entete nav a[href="${cible}"]`);
      assert.ok(await bouton.isVisible(), "bouton Menu invisible");
      assert.equal(await bouton.getAttribute("aria-expanded"), "false");
      assert.equal(await lien.isVisible(), false, "lien visible avant ouverture");
      assert.ok(await page.locator(".entete nav .btn").isVisible(), "bouton d’action masqué");
      await bouton.click();
      assert.equal(await bouton.getAttribute("aria-expanded"), "true");
      assert.ok(await lien.isVisible(), "lien invisible après ouverture : " + cible);
      const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(largeur <= 390, "défilement horizontal : " + largeur);
      await page.keyboard.press("Escape");
      assert.equal(await bouton.getAttribute("aria-expanded"), "false");
      assert.equal(await lien.isVisible(), false);
      await bouton.click();
      if (cible.startsWith("#")) { await lien.click(); assert.equal(await bouton.getAttribute("aria-expanded"), "false", "menu resté ouvert après un clic"); }
    } finally { await contexte.close(); }
  });

  test(`menu ordinateur : ${chemin} → ${cible}, liens visibles, pas de bouton`, async () => {
    const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await contexte.newPage();
    try {
      await page.goto(BASE + chemin);
      assert.equal(await page.locator(".entete .menu-btn").isVisible(), false);
      assert.ok(await page.locator(`.entete nav a[href="${cible}"]`).isVisible());
    } finally { await contexte.close(); }
  });
}
