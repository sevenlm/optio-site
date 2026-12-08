// Génère une page statique par technologie (technologies/<id>.html) et par tendance (tendances/<id>.html)
// depuis data/*.json, deux pages d’index et le bloc « fiches » de sitemap.xml.
// Usage : npm run fiches (écrit les pages, non versionnées) · --sitemap remplit aussi le bloc fiches de sitemap.xml (déploiement)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lireDonnees, remplacerBloc } from "./landing.mjs";
import { gabaritsCommuns, valeursCommunes } from "./site.mjs";

export const SITE = "https://www.weareoptio.fr/";
const AXES = ["Juridique", "Financier", "Humain", "Réglementaire", "Pratiques technologiques"];
const URGENCES = ["Forte", "Élevée", "Moyenne", "Faible"];
const DOMAINES = ["Infrastructure bas niveau", "Middleware", "Données", "Services aux opérations", "Applications et postes de travail"];
const SORTIES = ["difficile", "exigeante", "maîtrisable", "facilitée"];
const TYPES = { p: "Propriétaire", e: "Ouvert ou source disponible, éditeur unique", o: "Ouvert, gouvernance partagée" };

const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cmp = (a, b) => a.localeCompare(b, "fr");
const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let COMMUNS = null;
const communs = () => (COMMUNS ??= valeursCommunes(RACINE));

export function couper(texte, max) {
  const t = String(texte ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const c = t.slice(0, max - 1);
  return c.slice(0, c.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "") + "…";
}

export function titreTechnologie(nom) {
  for (const t of [`Sortir de ${nom} : alternatives | Optio`, `Alternatives à ${nom} | Optio`, `${nom} | Optio`]) if (t.length <= 60) return t;
  return couper(nom, 52) + " | Optio";
}

export function titreTendance(titre) {
  for (const t of [`${titre} | Radar des dépendances`, `${titre} | Optio`]) if (t.length <= 60) return t;
  return couper(titre, 52) + " | Optio";
}

const sources = l => (l || []).length ? `<h2>Sources</h2>\n<ul class="sources">${l.map(s =>
  `<li>${s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.titre)}</a>` : esc(s.titre)}</li>`).join("")}</ul>` : "";

function page({ chemin, titre, description, h1, fil, corps, robots }) {
  const url = SITE + chemin;
  const { entete, pied } = gabaritsCommuns(RACINE, chemin.endsWith("/") ? chemin + "index.html" : chemin, communs());
  const ariane = { "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: fil.map(([nom, lien], i) => ({ "@type": "ListItem", position: i + 1, name: nom, item: SITE + lien })) };
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">${robots ? `\n<meta name="robots" content="${robots}">` : ""}
<meta property="og:type" content="article">
<meta property="og:site_name" content="Optio">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}img/radar/partage.png">
<meta name="theme-color" content="#0D2140">
<link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../assets/img/apple-touch-icon.png">
<link rel="preload" href="../assets/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/css/charte.css">
<link rel="stylesheet" href="../assets/css/optio.css">
<link rel="stylesheet" href="../fiches.css">
<script type="application/ld+json">${JSON.stringify(ariane)}</script>
</head>
<body>
${entete}
<main id="contenu" class="fiche"><div class="c">
<nav class="ariane" aria-label="Fil d’Ariane">${fil.map(([nom, lien], i) => i === fil.length - 1 ? `<span aria-current="page">${esc(nom)}</span>` : `<a href="../${lien}">${esc(nom)}</a>`).join(" › ")}</nav>
<h1>${esc(h1)}</h1>
${corps}
<aside class="appel"><p>Vous voulez savoir combien coûte votre dépendance et en combien de temps vous pourriez partir ?</p><p><a class="btn btn-sun" href="${esc(communs().rdv)}" target="_blank" rel="noopener">Parlons-en trente minutes</a> <a href="../radar-des-dependances.html">ou explorez le radar</a></p></aside>
</div></main>
${pied}
<script src="../assets/js/optio.js" defer></script>
<script src="../js/config.js"></script>
<script src="../js/mesure.js"></script>
</body>
</html>
`;
}

// Contenu principal d’une fiche, en mots (du titre au bloc d’appel), pour décider de son indexation.
export const SEUIL_MOTS = 250;
export function motsContenu(html) {
  const m = html.match(/<h1>([\s\S]*?)<aside class="appel">/);
  return m ? m[1].replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length : 0;
}
// Pages à déclarer dans le sitemap : toutes sauf celles marquées noindex.
export const indexables = f => [...f.keys()].filter(k => k.endsWith(".html") && !f.get(k).includes('content="noindex')).sort();

export function pageTechnologie(t, d) {
  const parNom = new Map(d.technologies.map(x => [x.nom, x]));
  const meca = new Map(d.mecanismes.map(x => [x.id, x]));
  const sortie = SORTIES[t.anneau];
  const alts = (t.alternatives || []).filter(a => a && a !== "—").map(a => {
    const x = parNom.get(a);
    return x ? `<li><a href="${esc(x.id)}.html">${esc(a)}</a> <span class="doux">(sortie ${SORTIES[x.anneau]})</span>. ${esc(x.pourquoi)}</li>` : `<li>${esc(a)}</li>`;
  });
  const tendances = d.tendances.filter(x => (x.technologies || []).includes(t.nom)).sort((a, b) => a.anneau - b.anneau || cmp(a.titre, b.titre));
  const leviers = d.leviers.filter(l => (l.technologies || []).includes(t.nom));
  const mecas = [...new Set(tendances.flatMap(x => x.mecanismes || []))].map(id => meca.get(id)).filter(Boolean).slice(0, 4);
  const voisins = d.technologies.filter(x => x !== t && x.categories.some(c => t.categories.includes(c)) && !(t.alternatives || []).includes(x.nom))
    .sort((a, b) => cmp(a.nom, b.nom)).slice(0, 12);
  const citeePar = d.technologies.filter(x => (x.alternatives || []).includes(t.nom)).sort((a, b) => cmp(a.nom, b.nom));
  const liste = l => `<ul class="colonnes">${l.map(x => `<li><a href="${esc(x.id)}.html">${esc(x.nom)}</a></li>`).join("")}</ul>`;
  const corps = [
    `<p class="meta">${[t.editeur, DOMAINES[t.quadrant], TYPES[t.type]].filter(Boolean).map(esc).join(" · ")}</p>`,
    `<p class="anneau a${t.anneau}">Sortie ${sortie}</p>`,
    `<h2>Pourquoi la sortie est ${sortie}</h2>\n<p>${esc(t.pourquoi)}</p>`,
    `<h2>Ce qui crée la dépendance</h2>\n<p>${esc(t.dependance)}</p>`,
    alts.length ? `<h2>Alternatives à ${esc(t.nom)}</h2>\n<ul>${alts.join("")}</ul>` : "",
    leviers.length ? `<h2>Les leviers pour en sortir</h2>\n<ul>${leviers.map(l => `<li><strong>${esc(l.titre)}.</strong> ${esc(l.principe)} ${(l.mise_en_oeuvre || []).map(esc).join(" ")} <span class="doux">Critère de réussite : ${esc(l.verification)}</span></li>`).join("")}</ul>` : "",
    mecas.length ? `<h2>Comment l’enfermement se met en place</h2>\n<ul>${mecas.map(m => `<li><strong>${esc(m.nom)}.</strong> ${esc(m.fonctionnement)} <span class="doux">Signal d’alerte : ${esc(m.signal)}</span></li>`).join("")}</ul>` : "",
    tendances.length ? `<h2>Tendances qui concernent ${esc(t.nom)}</h2>\n<ul>${tendances.map(x => `<li><a href="../tendances/${esc(x.id)}.html">${esc(x.titre)}</a> <span class="doux">(urgence ${URGENCES[x.anneau].toLowerCase()})</span></li>`).join("")}</ul>` : "",
    citeePar.length ? `<h2>Citée comme alternative à</h2>\n${liste(citeePar)}` : "",
    voisins.length ? `<h2>Dans la même catégorie</h2>\n<p class="doux">${esc(t.categories.join(" · "))}</p>\n${liste(voisins)}` : "",
    sources(t.sources),
    `<p class="suite"><a href="../radar.html#${esc(t.id)}">Ouvrir ${esc(t.nom)} dans le radar</a></p>`,
  ].filter(Boolean).join("\n");
  const args = { chemin: `technologies/${t.id}.html`, titre: titreTechnologie(t.nom),
    description: couper(`${t.nom}${t.editeur ? ` (${t.editeur})` : ""} : sortie ${sortie}. ${t.pourquoi}`, 155),
    h1: `Sortir de ${t.nom}`, fil: [["Optio", "index.html"], ["Technologies", "technologies/"], [t.nom, `technologies/${t.id}.html`]], corps };
  const html = page(args);
  return motsContenu(html) < SEUIL_MOTS ? page({ ...args, robots: "noindex, follow" }) : html;
}

export function pageTendance(t, d) {
  const meca = new Map(d.mecanismes.map(x => [x.id, x]));
  const lev = new Map(d.leviers.map(x => [x.id, x]));
  const parNom = new Map(d.technologies.map(x => [x.nom, x]));
  const techs = [...new Set(t.technologies || [])].map(n => parNom.get(n)).filter(Boolean).sort((a, b) => cmp(a.nom, b.nom));
  const mecas = (t.mecanismes || []).map(id => meca.get(id)).filter(Boolean);
  const levs = (t.leviers || []).map(l => [lev.get(l.id), l.commentaire]).filter(([x]) => x);
  const corps = [
    `<p class="meta">Axe ${esc(AXES[t.quadrant].toLowerCase())} · urgence ${esc(URGENCES[t.anneau].toLowerCase())}</p>`,
    `<h2>Ce qui se passe</h2>\n<p>${esc(t.tendance)}</p>`,
    `<h2>Le déclencheur</h2>\n<p>${esc(t.declencheur)}</p>`,
    `<h2>Le risque pour votre organisation</h2>\n<p>${esc(t.risque)}</p>`,
    techs.length ? `<h2>Technologies concernées</h2>\n<ul class="colonnes">${techs.map(x => `<li><a href="../technologies/${esc(x.id)}.html">${esc(x.nom)}</a></li>`).join("")}</ul>`
      : t.sans_technologie ? `<h2>Technologies concernées</h2>\n<p><strong>Aucune technologie précise du radar.</strong> ${esc(t.sans_technologie)}</p>` : "",
    mecas.length ? `<h2>Comment l’enfermement se met en place</h2>\n<ul>${mecas.map(m => `<li><strong>${esc(m.nom)}.</strong> ${esc(m.fonctionnement)} <span class="doux">Signal d’alerte : ${esc(m.signal)}</span></li>`).join("")}</ul>` : "",
    levs.length ? `<h2>Les leviers pour garder le choix</h2>\n<ul>${levs.map(([x, c]) => `<li><strong>${esc(x.titre)}.</strong> ${esc(c)} ${esc(x.principe)}</li>`).join("")}</ul>` : "",
    sources(t.sources),
    `<p class="suite"><a href="../radar.html#${esc(t.id)}">Ouvrir cette tendance dans le radar</a></p>`,
  ].filter(Boolean).join("\n");
  return page({ chemin: `tendances/${t.id}.html`, titre: titreTendance(t.titre),
    description: couper(t.risque, 155), h1: t.titre,
    fil: [["Optio", "index.html"], ["Tendances", "tendances/"], [t.titre, `tendances/${t.id}.html`]], corps });
}

export function indexTechnologies(d) {
  const corps = `<p class="chapo">${d.technologies.length} technologies d’éditeurs et projets ouverts, classées selon la difficulté typique d’une sortie, avec leurs alternatives et leurs sources.</p>\n` +
    SORTIES.map((s, i) => `<h2>Sortie ${s}</h2>\n<ul class="colonnes">${d.technologies.filter(t => t.anneau === i).sort((a, b) => cmp(a.nom, b.nom))
      .map(t => `<li><a href="${esc(t.id)}.html">${esc(t.nom)}</a></li>`).join("")}</ul>`).join("\n");
  return page({ chemin: "technologies/", titre: "Sortir d’une technologie : alternatives | Optio",
    description: `${d.technologies.length} technologies classées selon la difficulté de sortie, avec leurs alternatives : virtualisation, cloud, bases de données, outils collaboratifs.`,
    h1: "Technologies et alternatives", fil: [["Optio", "index.html"], ["Technologies", "technologies/"]], corps });
}

export function indexTendances(d) {
  const corps = `<p class="chapo">${d.tendances.length} tendances qui renforcent la dépendance des organisations à leurs fournisseurs numériques, classées par axe et par urgence.</p>\n` +
    AXES.map((a, i) => `<h2>${a}</h2>\n<ul>${d.tendances.filter(t => t.quadrant === i).sort((x, y) => x.anneau - y.anneau || cmp(x.titre, y.titre))
      .map(t => `<li><a href="${esc(t.id)}.html">${esc(t.titre)}</a> <span class="doux">(urgence ${URGENCES[t.anneau].toLowerCase()})</span></li>`).join("")}</ul>`).join("\n");
  return page({ chemin: "tendances/", titre: "Tendances de la dépendance numérique | Optio",
    description: `${d.tendances.length} tendances juridiques, financières, humaines, réglementaires et technologiques qui renforcent la dépendance numérique, avec leurs sources.`,
    h1: "Tendances de la dépendance numérique", fil: [["Optio", "index.html"], ["Tendances", "tendances/"]], corps });
}

export function fichiers(d) {
  const f = new Map();
  for (const t of d.technologies) f.set(`technologies/${t.id}.html`, pageTechnologie(t, d));
  for (const t of d.tendances) f.set(`tendances/${t.id}.html`, pageTendance(t, d));
  f.set("technologies/index.html", indexTechnologies(d));
  f.set("tendances/index.html", indexTendances(d));
  return f;
}

export function blocSitemap(chemins) {
  return "\n" + chemins.map(c => `<url><loc>${SITE}${c.replace(/index\.html$/, "")}</loc></url>`).join("\n") + "\n";
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const verifier = process.argv.includes("--verifier");
  const f = fichiers(lireDonnees(racine));
  const plan = path.join(racine, "sitemap.xml");
  const planActuel = fs.readFileSync(plan, "utf8");
  // Le sitemap versionné garde un bloc vide ; il n’est rempli qu’au déploiement (--sitemap, voir pages.yml).
  if (process.argv.includes("--sitemap")) f.set("sitemap.xml", remplacerBloc(planActuel, "fiches", blocSitemap(indexables(f))));
  const perimes = [];
  for (const dossier of ["technologies", "tendances"]) {
    const attendus = new Set([...f.keys()].filter(k => k.startsWith(dossier + "/")).map(k => k.slice(dossier.length + 1)));
    const p = path.join(racine, dossier);
    for (const n of fs.existsSync(p) ? fs.readdirSync(p) : []) if (!attendus.has(n)) {
      perimes.push(`${dossier}/${n} (orpheline)`);
      if (!verifier) fs.unlinkSync(path.join(p, n));
    }
  }
  for (const [chemin, contenu] of f) {
    const p = path.join(racine, chemin);
    const actuel = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
    if (actuel === contenu) continue;
    perimes.push(chemin);
    if (!verifier) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, contenu); }
  }
  if (verifier && perimes.length) { console.error(`Fiches périmées (${perimes.length}) : lancez npm run fiches\n` + perimes.slice(0, 10).join("\n")); process.exit(1); }
  console.log(verifier ? "Fiches à jour" : `${[...f.keys()].filter(k => k.endsWith(".html")).length} pages générées, ${perimes.length} fichier(s) écrit(s) ou supprimé(s)`);
}
