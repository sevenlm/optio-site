// Pastilles écartées par un filtre : grisées et inertes (ni clic, ni survol, ni focus).
// Prérequis : python3 -m http.server 8765 à la racine du dépôt (voir outils.mjs).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { ouvrir, lancer } from "./outils.mjs";

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

test("filtre par axe : les pastilles grisées ne réagissent plus", async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await contexte.newPage(); page.setDefaultTimeout(10000);
  try {
    await ouvrir(page);
    await page.locator(".picto-axe").first().click();
    const grisee = page.locator(".blip.hors").first();
    await grisee.waitFor({ state: "attached" });
    assert.equal(await grisee.evaluate((e) => getComputedStyle(e).pointerEvents), "none");
    assert.equal(await grisee.getAttribute("tabindex"), "-1");
    assert.equal(await grisee.getAttribute("aria-hidden"), "true");
    const titre = () => page.evaluate(() => document.querySelector("#fiche h2")?.textContent || "");
    const avant = await titre();
    const r = await grisee.boundingBox();
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    const apres = await titre();
    assert.equal(apres, avant, "un clic sur une pastille grisée a ouvert sa fiche");
    // les pastilles actives restent cliquables
    const active = page.locator(".blip:not(.hors)").first();
    assert.equal(await active.evaluate((e) => getComputedStyle(e).pointerEvents) === "none", false);
  } finally { await contexte.close(); }
});

test("menu de filtre : une option à 0 résultat ne se sélectionne pas", async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await contexte.newPage(); page.setDefaultTimeout(10000);
  try {
    await ouvrir(page);
    await page.fill("#recherche", "Savoir non documenté");
    await page.locator(".menu .declencheur").first().click();
    const vide = page.locator(".menu .option.vide").first();
    await vide.waitFor();
    assert.equal(await vide.getAttribute("aria-disabled"), "true");
    await vide.click({ force: true }); // clic forcé : Playwright refuse déjà un élément aria-disabled
    assert.equal(await vide.getAttribute("aria-selected"), "false", "l’option vide a été sélectionnée");
  } finally { await contexte.close(); }
});
