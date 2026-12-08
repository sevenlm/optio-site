# Pages du cabinet

Accueil, offres, méthode, ressources, actualités, contact, manifeste et mentions légales sont **générés** par `scripts/site.mjs` à chaque déploiement. Les fichiers `index.html`, `offres/…` à la racine du dépôt ne sont pas versionnés : pour modifier une page, modifiez sa source ici.

| Je veux changer… | Fichier |
|---|---|
| le texte d’une page | `site/pages/<page>.html` (ex. `site/pages/offres/plan-b.html`) |
| le titre ou la description vus par Google et LinkedIn | le bloc `<!-- { "titre": …, "description": … } -->` en tête de la page |
| le menu du haut | `site/gabarits/entete.html` |
| le pied de page | `site/gabarits/pied.html` |
| une actualité ou un événement de l’agenda | `site/actualites.json` |
| les couleurs, la typographie | `assets/css/optio.css` |

## Emplacements remplis automatiquement

- `{{racine}}` : préfixe des liens internes (`` ou `../`). Écrire `href="{{racine}}methode.html"`.
- `{{rdv}}` : lien de prise de rendez-vous (`calLien` de `js/config.js`).
- `{{nb.tendances}}`, `{{nb.technologies}}`, `{{nb.mecanismes}}`, `{{nb.leviers}}` : compteurs du radar, lus dans `data/`.
- `{{actualites.une}}` (3 dernières), `{{actualites.liste}}`, `{{agenda.une}}`, `{{agenda}}` : depuis `site/actualites.json`. Un événement dont la date de fin est passée disparaît seul au déploiement suivant.

Le JSON-LD (organisation, fil d’Ariane, FAQ) est construit à partir des métadonnées et des blocs `<details><summary>` de la page : la FAQ structurée reste donc identique au texte visible.

## Vérifier en local

```sh
npm run site        # génère les pages
npm test            # contrôle : emplacements remplis, « Optio », pas de tiret long, un seul h1, JSON-LD
python3 -m http.server 8765   # puis http://localhost:8765/
```

## Ajouter une page

Créer `site/pages/<nom>.html` avec son bloc de métadonnées, puis l’ajouter à `sitemap.xml` et à `.gitignore` (un test vérifie les deux). Le déploiement publie toutes les pages HTML de la racine : rien d’autre à faire. Un nouveau dossier (comme `offres/`) doit en revanche être ajouté à la copie de `.github/workflows/pages.yml` et à la `Containerfile`.
