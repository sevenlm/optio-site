// Partenaires (site/partenaires.json) : une seule liste, rendue sur l’accueil et sur la landing du radar.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { blocsPartenaires } from "../../scripts/site.mjs";

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const GROUPES = { technologique: "Partenaires technologiques", conseil: "Partenaires conseil et expertise" };
const donnees = (partenaires) => ({ groupes: GROUPES, partenaires });

test("partenaires : un groupe par type, groupe vide masqué, rôle facultatif", () => {
  const b = blocsPartenaires(donnees([
    { nom: "A & B", groupe: "conseil", role: "Rôle de A.", statut: "en cours" },
    { nom: "C", groupe: "conseil", role: "", statut: "signé" }
  ]), RACINE);
  assert.match(b.accueil, /<section class="band tight" id="partenaires">/);
  assert.match(b.accueil, /<h2>Nos partenaires<\/h2>/);
  assert.match(b.accueil, /<h3[^>]*>Partenaires conseil et expertise<\/h3>/);
  assert.doesNotMatch(b.accueil, /Partenaires technologiques/);
  assert.match(b.accueil, /<h4>A &amp; B<\/h4><p>Rôle de A\.<\/p>/);
  assert.match(b.accueil, /<h4>C<\/h4><\/div>/);
  assert.doesNotMatch(b.accueil, /commission/);
  assert.match(b.radar, /<h2 id="t-partenaires">Avec nos partenaires<\/h2>/);
  assert.match(b.radar, /<dt>Partenaires conseil et expertise<\/dt><dd>A &amp; B, C<\/dd>/);
});

test("partenaires : liste vide, aucun bloc", () => {
  assert.deepEqual(blocsPartenaires(donnees([]), RACINE), { accueil: "", radar: "" });
});

test("partenaires : textes provisoires, groupe, statut ou logo invalides refusés", () => {
  const p = { nom: "X", groupe: "conseil", role: "R.", statut: "signé" };
  assert.throws(() => blocsPartenaires(donnees([{ ...p, role: "[À COMPLÉTER : rôle]" }]), RACINE), /provisoire/);
  assert.throws(() => blocsPartenaires(donnees([{ ...p, groupe: "autre" }]), RACINE), /groupe/);
  assert.throws(() => blocsPartenaires(donnees([{ ...p, statut: "peut-être" }]), RACINE), /statut/);
  assert.throws(() => blocsPartenaires(donnees([{ ...p, logo: "assets/img/absent.png" }]), RACINE), /logo/);
});

test("partenaires : logo présent dans le dépôt affiché avec un texte alternatif", () => {
  const b = blocsPartenaires(donnees([{ nom: "X", groupe: "technologique", role: "R.", statut: "signé", logo: "assets/img/favicon.svg" }]), RACINE);
  assert.match(b.accueil, /<img src="assets\/img\/favicon\.svg" alt="X" height="40" loading="lazy">/);
});

test("partenaires : données du dépôt valides, sans crochet visible sur les pages générées", () => {
  const d = JSON.parse(fs.readFileSync(path.join(RACINE, "site/partenaires.json"), "utf8"));
  const b = blocsPartenaires(d, RACINE);
  for (const html of [b.accueil, b.radar]) assert.doesNotMatch(html, /[[\]]|À COMPLÉTER/);
});
