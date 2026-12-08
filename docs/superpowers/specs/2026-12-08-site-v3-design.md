# Site v3 : pages du cabinet

*Décidé le 8 décembre 2026 (approche A).*

## Intention

Le site actuel fait « scolaire ». Un DSI, un CTO ou un directeur financier qui arrive de LinkedIn ou d’un e-mail doit comprendre en quelques secondes ce qu’Optio fait pour lui et ressentir confiance, qualité et expertise. Base : la maquette « OptiO — site v3 » (14 pages, charte bleu clair, jaune, vert) produite avec Claude à partir des sites de cabinets et d’ESN et de la page de l’associé.

## Approches

| Approche | Retenue | Raison |
|---|---|---|
| A · Nouvelle charte pour les pages du cabinet ; le radar, son application, son rapport PDF et les fiches gardent leur identité | Oui | Mise en ligne rapide, sans casser le radar ni ses tests. |
| B · Tout le site d’un coup | Plus tard | Trois à quatre fois plus de travail (application, PDF, générateur de fiches). |

## Décisions

- **Modularisation** : `site/pages/**` (contenu de `<main>` et métadonnées JSON), `site/gabarits/` (squelette, en-tête, pied), `site/actualites.json`, générateur `scripts/site.mjs`. Pages générées à la racine au déploiement, non versionnées, comme les fiches.
- **Écarté de la maquette** : sa copie de `radar-des-dependances.html` (ancien prototype), les balises `claude:search` et `artifact-thumbnail`, les compteurs écrits en dur, le domaine sans `www`.
- **Conservé de l’existant** : mentions légales actuelles (Plausible, TVA, stockage local du radar), équipe de la page du radar (Séven, Eric, Nicolas, prénoms seuls), lien de rendez-vous cal.com 30 minutes, Plausible sur toutes les pages, `accueil-alternatif.html`.
- **Ancien accueil** : remplacé ; la version précédente reste accessible par l’étiquette git posée avant la fusion.
- **Liens** : `index.html#contact` devient `contact.html` (radar, fiches) ; « Découvrir l’accompagnement » mène à `offres/`.
- **Actualités** : données vérifiées contre leurs sources (12 actualités, 4 événements) ; les événements passés disparaissent au déploiement suivant.
- **Ligne éditoriale** : « Optio », apostrophes typographiques, aucun tiret long, pas de « gratuit » comme argument, aucun chiffre ni témoignage inventé (les phrases de prospects sont signalées comme situations types), IRN présenté comme préparé et prolongé, jamais délivré ni créé par Optio.

## Harmonisation du radar (8 décembre 2026, approche B)

- **Clair partout** : le mode sombre est retiré (application, page du radar, « Comprendre », fiches, rapport).
- **En-tête et pied communs** sur la page du radar, « Comprendre » et les fiches ; l’application reçoit l’en-tête commun, non collant, au-dessus de sa bande. Le menu de sections de la page du radar disparaît. Le bouton de l’en-tête devient « Explorer le radar » sur ces pages, « Prendre rendez-vous » ailleurs ; il reste visible sur téléphone à côté du menu.
- **CSS** : `assets/css/charte.css` (polices, couleurs, boutons, en-tête, pied ; règles de l’en-tête limitées à `.top`) chargé partout ; `assets/css/optio.css` pour les pages du cabinet, la page du radar, « Comprendre » et les fiches ; l’application garde son propre style sur les jetons v3.
- **Rapport imprimé** : bandeaux bleu nuit, filet et bouton jaunes, logo v3 (« Opti » et l’anneau). Les couleurs d’urgence gardent leur sens.
- **Captures** et image de partage régénérées.

## Hors périmètre

- Photos et présentation détaillée de l’équipe (accord des associés à obtenir).
