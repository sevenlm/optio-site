# Leviers collectifs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ajouter Clarity, quatre leviers collectifs ou d’ouverture et le critère « Solidité de l’alternative ».

**Architecture:** Données dans `data/*.json`, critères communs dans `radar.html` (`criteres.communs`), compteurs statiques dans `radar-des-dependances.html`. Pas de nouvelle interface.

**Tech Stack:** JSON, HTML/JS en ligne, `node:test` + Playwright, Python 3.

**Spec:** `docs/superpowers/specs/2026-12-07-leviers-collectifs-design.md`

## Global Constraints

- Apostrophes typographiques (’), pas de tiret long visible, sources réelles et datées, jamais les articles de l’utilisateur.
- `python3 scripts/check-data.py`, `node scripts/landing.mjs --verifier`, `npm test`, `npm run test:e2e` verts.
- Branche `feat/leviers-collectifs`.

## Review Focus

- Alternatives de Clarity conformes aux règles (même groupe de catégorie, anneau meilleur) → `check-data.py`.
- Compteurs statiques : 293 technologies, 40 leviers → `landing.mjs --verifier`.
- Levier renommé garde l’id `achats-et-investissements-groupes` (rapports et liens existants) → test e2e.
- Aucune affirmation chiffrée sur Clarity sans source → relecture.

---

### Task 1: Données et critère

**Files:** `data/technologies.json`, `data/tendances.json`, `data/leviers.json`, `radar.html`, `radar-des-dependances.html`, test `tests/e2e/leviers-collectifs.test.mjs`

- [ ] **Step 1: Test** `leviers-collectifs.test.mjs` : sur `radar.html#technologies`, la fiche Clarity s’ouvre et contient « Solidité de l’alternative » et « OpenProject » ; vue leviers : les titres des leviers `association-de-mutualisation`, `do-tank-sur-un-sujet-precis`, `valorisation-dun-actif-interne` et l’id `achats-et-investissements-groupes` (titre « Investissement groupé : étude commune puis coentreprise ») existent.
- [ ] **Step 2:** lancer le test → échec.
- [ ] **Step 3:** Recherche et sources (Clarity, TOSIT, ADULLACT, OW2, Cigref, Do Tank Alliancy, Amundi ALTO, coentreprises entre utilisateurs).
- [ ] **Step 4:** Données : Clarity (quadrant 3, anneau 1, `p`, alternatives OpenProject), lien vers tendances Broadcom ; trois leviers ajoutés et le levier groupé réécrit ; critère commun ; compteurs 293 et 40.
- [ ] **Step 5:** contrôles + `npm test` + `npm run test:e2e` verts.
- [ ] **Step 6:** Commit `feat(leviers): leviers collectifs, Clarity et solidité de l’alternative`.
