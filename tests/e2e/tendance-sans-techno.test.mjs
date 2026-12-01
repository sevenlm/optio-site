// Tendances sans technologie liée : une explication propre à la tendance, et aucun « 0 technologie »
// dans l’aperçu ni dans le rapport. Prérequis : python3 -m http.server 8765 (voir outils.mjs).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { BASE, ouvrir, adresseRapport, lancer } from "./outils.mjs";

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

test("fiche : explication de l’absence de technologie, reprise des données", async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await contexte.newPage();
  try {
    await ouvrir(page, "radar.html#savoir-non-documente");
    const bloc = page.locator(".technos-liees .alt-vide");
    await bloc.waitFor();
    const texte = await bloc.textContent();
    assert.match(texte, /^Aucune technologie précise du radar\. Le savoir non documenté peut concerner n’importe quel système/);
    // aperçu : pas de « 0 technologie », pas de « dont 0 urgente »
    await page.click(".fiche-haut .retenir");
    await page.click("#mon-radar");
    const apercu = await page.locator(".apercu").textContent();
    assert.doesNotMatch(apercu, /\b0 technologie|dont 0/);
    assert.match(apercu, /Aucune technologie retenue\./);
    assert.match(apercu, /1 tendance, aucune urgente/);
  } finally { await contexte.close(); }
});

test("rapport : sélection sans technologie, message clair au lieu de zéros", async () => {
  const contexte = await navigateur.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await contexte.newPage();
  try {
    await page.goto(BASE + adresseRapport("t=savoir-non-documente"));
    const synth = page.locator("#ch-synthese");
    await synth.waitFor();
    const texte = await synth.textContent();
    assert.doesNotMatch(texte, /\b0 technologie|dont 0/);
    assert.match(texte, /Aucune technologie retenue\./);
    assert.equal(await synth.locator(".barres-anneau").count(), 0);
  } finally { await contexte.close(); }
});
