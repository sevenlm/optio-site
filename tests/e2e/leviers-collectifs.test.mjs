// Leviers collectifs et d’ouverture, Clarity et critère « Solidité de l’alternative ».
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { ouvrir, lancer } from "./outils.mjs";

let navigateur;
before(async () => { navigateur = await lancer(); });
after(async () => { await navigateur.close(); });

async function fiche(id, sel = ".fiche") {
  const contexte = await navigateur.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await contexte.newPage();
  await ouvrir(page, "radar.html#" + id);
  await page.locator(sel).first().waitFor({ timeout: 5000 });
  await page.waitForTimeout(200);
  const texte = await page.evaluate((s) => document.querySelector(s).textContent, sel);
  await contexte.close();
  return texte;
}

test("Clarity : alternative OpenProject et critère de solidité", async () => {
  const t = await fiche("clarity");
  assert.match(t, /Broadcom/);
  assert.match(t, /OpenProject/);
  assert.match(t, /Solidité de l’alternative/);
});

test("leviers collectifs et d’ouverture présents", async () => {
  assert.match(await fiche("achats-et-investissements-groupes", "#lev-dialog"), /Investissement groupé : étude commune puis coentreprise/);
  for (const id of ["association-de-mutualisation", "do-tank-sur-un-sujet-precis", "valorisation-dun-actif-interne"]) {
    assert.ok((await fiche(id, "#lev-dialog")).length > 200, id);
  }
});
