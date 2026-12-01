// Volet « Mon radar » vide : le mode d’emploi des étoiles passe en premier et se reconnaît tout de suite.
// Prérequis : python3 -m http.server 8765 à la racine du dépôt (voir outils.mjs).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { ouvrir } from "./outils.mjs";

let navigateur;
before(async () => { navigateur = await chromium.launch({ channel: "chrome" }); });
after(async () => { await navigateur.close(); });

test("volet vide : mode d’emploi en tête, bouton pour parcourir le radar", async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await contexte.newPage();
  try {
    await ouvrir(page);
    await page.click("#mon-radar");
    const premier = page.locator("#volet-corps > :first-child");
    assert.equal(await premier.getAttribute("class"), "volet-demarrer");
    assert.equal((await premier.locator("h3").textContent()).trim(), "Commencez votre sélection");
    assert.match(await premier.textContent(), /☆ Retenir/);
    assert.equal(await page.locator("#volet-corps .volet-aide").count(), 0, "ancienne phrase d’aide encore affichée");
    await premier.locator("button").click();
    assert.equal(await page.locator("#mon-radar").getAttribute("aria-expanded"), "false", "le volet devrait se fermer");
    // dès qu’un élément est retenu, le mode d’emploi disparaît
    await page.locator(".ld-etoile").first().click();
    await page.click("#mon-radar");
    assert.equal(await page.locator("#volet-corps .volet-demarrer").count(), 0);
  } finally { await contexte.close(); }
});
