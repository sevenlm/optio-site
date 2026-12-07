# Leviers collectifs, Clarity et solidité de l’alternative

*Conception validée en séance le 7 décembre 2026 (approche A).*

## Intention

Un DSI seul pèse peu face à un éditeur qui augmente ses prix. Le radar doit montrer les leviers qu’on actionne à plusieurs (associations, do tanks, investissement groupé) ou en retournant l’équation (vendre son propre actif), et aider à juger si l’alternative envisagée tiendra la charge.

## Décisions de l’utilisateur

- Clarity (ex-CA Clarity PPM, Broadcom) entre dans le radar : l’utilisateur signale de fortes hausses.
- Quatre leviers distincts :
  1. **Association de mutualisation** : structure pérenne qui traite plusieurs sujets (TOSIT, puis d’autres à vérifier).
  2. **Do tank** : groupe limité dans le temps, sur un sujet précis, qui livre un résultat. Liste non exhaustive.
  3. **Investissement groupé** : étude commune, puis création d’une coentreprise.
  4. **Valorisation d’un actif interne en produit éditeur** : exemple d’Amundi avec ALTO (Amundi Technology).
- Nouveau critère de choix de l’alternative : pour l’open source, taille et vie de la communauté ; pour un éditeur, références et ampleur des déploiements.

## Approches envisagées

| Approche | Retenue | Raison |
|---|---|---|
| A · Tout dans les structures existantes (technologie, leviers, critère commun) | Oui | Livre vite, aucune nouvelle interface, contrôles existants. |
| B · A plus un annuaire des collectifs (nouvelle liste et vue) | Plus tard | Utile si la liste grossit ; demande vue, contrôles, entretien. |
| C · Solidité évaluée alternative par alternative | Plus tard | Parlant mais ~300 fiches à sourcer. |

## Conception (choix du constructeur, à corriger si besoin)

- **Clarity** dans `data/technologies.json` : éditeur Broadcom, quadrant 3 (Services aux opérations), anneau 1 (exigeante), type `p`, catégories « Gestion de portefeuille de projets (PPM) » et « Gestion de projet et de tickets » pour que OpenProject soit une alternative valide (même groupe, anneau meilleur). Autres alternatives PPM seulement si sourcées. Dépendance décrite par la pratique (poussée vers le SaaS et l’abonnement, ajouts de prix à la maintenance) ; aucun pourcentage sans source primaire ou presse spécialisée. Rattachée à la ou aux tendances Broadcom existantes.
- **Leviers** dans `data/leviers.json` :
  - le levier `achats-et-investissements-groupes` garde son identifiant (pas de lien cassé), devient « Investissement groupé : étude commune puis coentreprise », axe 1, avec étapes, critère de réussite, limites et sources réelles (la source « Observation Optio » part si une source vérifiable la remplace) ;
  - trois nouveaux leviers : association de mutualisation (axe 2, Humain), do tank (axe 2), valorisation d’un actif interne (axe 1, Financier) ;
  - les listes non exhaustives vont dans `mise_en_oeuvre` et `sources`, chaque nom vérifié sur une source datée. Pistes à vérifier : associations TOSIT, ADULLACT, OW2, Cigref ; do tank Alliancy (article sponsorisé par Red Hat, à signaler ou remplacer). Open CIO Summit écarté (think tank permanent).
  - liens `lies` entre les quatre leviers et avec `cout-total-de-la-dependance`.
- **Critère commun** « Solidité de l’alternative » ajouté à `criteres.communs` de `radar.html` (et aux fiches générées si elles affichent ces critères).
- Compteurs statiques, glossaire et textes de la page de présentation mis à jour si les nombres changent.

## Contraintes

- `check-data.py`, `check-cases.py`, `landing.mjs --verifier`, `npm test`, `npm run test:e2e` verts.
- Apostrophes typographiques, pas de tiret long dans le texte visible.
- Ne jamais citer les articles de l’utilisateur comme source.
- Branche `feat/leviers-collectifs`, jamais de commit direct sur main.

## Hors périmètre

- Annuaire des collectifs (B) et évaluation par alternative (C).
