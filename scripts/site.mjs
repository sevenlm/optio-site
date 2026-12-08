// Pages du cabinet (accueil, offres, méthode, manifeste…) : assemble site/pages/** avec les gabarits de site/gabarits/.
// Usage : node scripts/site.mjs   (écrit les pages à la racine du dépôt ; elles ne sont pas versionnées, voir .gitignore)
// Une page source commence par ses métadonnées JSON dans un commentaire <!-- … -->, suivies du contenu de <main>.
// Emplacements disponibles dans les pages et gabarits : voir valeursCommunes() et blocsActualites().
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SITE = "https://www.weareoptio.fr/";
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOIS_COURT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function lirePage(texte) {
  const m = texte.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n?/);
  if (!m) throw new Error("page sans métadonnées : la page doit commencer par <!-- {json} -->");
  return { meta: JSON.parse(m[1]), contenu: texte.slice(m[0].length) };
}

export const racineDe = (chemin) => "../".repeat(chemin.split("/").length - 1);
export const urlCanonique = (chemin) => SITE + chemin.replace(/(^|\/)index\.html$/, "$1");

export function remplir(gabarit, valeurs) {
  return gabarit.replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
    if (!(k in valeurs)) throw new Error("emplacement inconnu : {{" + k + "}}");
    return valeurs[k];
  });
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const texte = (h) => h.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export function faqDepuis(html) {
  return [...html.matchAll(/<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => ({ q: texte(m[1]), r: texte(m[2]) }));
}

export function dateLongue(iso) {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
}

export const agendaAVenir = (agenda, jour) => agenda.filter((e) => e.fin >= jour).sort((a, b) => a.debut.localeCompare(b.debut));

function lireJson(racine, f) { return JSON.parse(fs.readFileSync(path.join(racine, f), "utf8")); }

function dateGit(racine, fichier) {
  try { return execFileSync("git", ["log", "-1", "--format=%cs", "--", fichier], { cwd: racine, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null; } catch { return null; }
}

function valeursCommunes(racine) {
  const nb = (f) => String(lireJson(racine, `data/${f}.json`).length);
  const config = fs.readFileSync(path.join(racine, "js/config.js"), "utf8");
  const rdv = (config.match(/calLien:\s*"([^"]+)"/) || [])[1];
  if (!rdv) throw new Error("calLien introuvable dans js/config.js");
  return { "nb.tendances": nb("tendances"), "nb.technologies": nb("technologies"), "nb.mecanismes": nb("mecanismes"), "nb.leviers": nb("leviers"), rdv };
}

function actualite(a, themes, complet) {
  const quand = a.date_affichee || dateLongue(a.date);
  const puces = complet ? a.themes.map((t) => `<span class="chip">${esc(themes[t])}</span>`).join("") : "";
  const pourquoi = complet ? `<p class="why-it"><b>Pourquoi c’est important :</b> ${esc(a.pourquoi)}</p>` : "";
  return `<li data-theme-tag="${a.themes.join(" ")}"><div class="m"><time datetime="${a.date}">${esc(quand)}</time><span>·</span><span>${esc(a.source)}</span>${puces}</div>\n<h3><a href="${esc(a.url)}" rel="noopener" target="_blank">${esc(a.titre)}</a></h3><p>${esc(a.resume)}</p>${pourquoi}</li>`;
}

function evenement(e) {
  const [a1, m1, j1] = e.debut.split("-").map(Number), [a2, m2, j2] = e.fin.split("-").map(Number);
  const jours = e.debut === e.fin ? `${j1}` : m1 === m2 ? `${j1}-${j2}` : `${j1}/${m1}-${j2}/${m2}`;
  return `<li><div class="d"><b>${jours}</b><span>${MOIS_COURT[m2 - 1]} ${a2}</span></div><div><h3><a href="${esc(e.url)}" rel="noopener" target="_blank">${esc(e.titre)}</a></h3><p>${esc(e.lieu)}</p>${e.texte ? `<p>${esc(e.texte)}</p>` : ""}</div></li>`;
}

function blocsActualites(racine, jour) {
  const d = lireJson(racine, "site/actualites.json");
  const actus = [...d.actualites].sort((a, b) => b.date.localeCompare(a.date));
  const agenda = agendaAVenir(d.agenda, jour);
  const liste = (l, complet) => `<ul class="news">${l.map((a) => actualite(a, d.themes, complet)).join("\n")}</ul>`;
  const ag = (l) => l.length ? `<ul class="agenda">${l.map(evenement).join("\n")}</ul>` : `<p class="muted">Pas d’événement annoncé pour le moment.</p>`;
  return {
    valeurs: {
      "actualites.une": liste(actus.slice(0, 3), false),
      "actualites.liste": liste(actus, true),
      "actualites.maj": dateLongue(dateGit(racine, "site/actualites.json") || jour),
      "agenda.une": ag(agenda.slice(0, 3)),
      agenda: ag(agenda)
    },
    itemList: { "@type": "ItemList", name: "Actualités sélectionnées par Optio", itemListElement: actus.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: a.url, name: a.titre })) }
  };
}

const ORGANISATION = {
  "@type": "ProfessionalService", "@id": SITE + "#organisation", name: "Optio", legalName: "Stratwise SAS", url: SITE,
  logo: SITE + "assets/img/logo-optio.png", image: SITE + "assets/img/og-optio.png",
  description: "Cabinet indépendant de management des dépendances technologiques : coût total de la dépendance, indice de réversibilité, preuve de sortie, migration et support.",
  email: "contact@stratwise.fr", telephone: "+33 9 81 10 18 77",
  address: { "@type": "PostalAddress", streetAddress: "55 rue Jean Jaurès", postalCode: "92170", addressLocality: "Vanves", addressCountry: "FR" },
  areaServed: "FR", slogan: "Don’t mind the gap.",
  knowsAbout: ["Dépendances technologiques", "Réversibilité", "Souveraineté numérique", "Résilience numérique", "Indice de résilience numérique (IRN)", "DORA", "NIS 2", "Open source", "Migration cloud"]
};
const SITE_WEB = { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "Optio", inLanguage: "fr-FR", publisher: { "@id": SITE + "#organisation" } };

function jsonld(meta, chemin, contenu, extra) {
  const graphe = [ORGANISATION, SITE_WEB];
  if (meta.fil && meta.fil.length) {
    const fil = [["Accueil", ""], ...meta.fil];
    graphe.push({ "@type": "BreadcrumbList", itemListElement: fil.map(([nom, u], i) => ({ "@type": "ListItem", position: i + 1, name: nom, item: SITE + u })) });
  }
  graphe.push(...(meta.jsonld || []), ...extra);
  const faq = faqDepuis(contenu);
  if (faq.length) graphe.push({ "@type": "FAQPage", mainEntity: faq.map(({ q, r }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) });
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graphe }).replace(/https:\/\/weareoptio\.fr\//g, SITE).replace(/</g, "\\u003c");
}

function listerPages(dossier, base = "") {
  return fs.readdirSync(path.join(dossier, base), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listerPages(dossier, path.posix.join(base, e.name)) : e.name.endsWith(".html") ? [path.posix.join(base, e.name)] : []);
}

export function construire(racine, { jour = new Date().toISOString().slice(0, 10) } = {}) {
  const g = (f) => fs.readFileSync(path.join(racine, "site/gabarits", f), "utf8");
  const [squelette, entete, pied] = [g("page.html"), g("entete.html"), g("pied.html")];
  const communs = valeursCommunes(racine);
  const actus = blocsActualites(racine, jour);
  const dossier = path.join(racine, "site/pages");
  return listerPages(dossier).sort().map((chemin) => {
    const { meta, contenu } = lirePage(fs.readFileSync(path.join(dossier, chemin), "utf8"));
    const racineRel = racineDe(chemin);
    const valeurs = { ...communs, ...actus.valeurs, racine: racineRel };
    const corps = remplir(contenu, valeurs).trim();
    const lienCourant = chemin === "index.html" ? "index.html" : chemin.replace(/index\.html$/, "");
    const tete = remplir(entete, valeurs).replaceAll(`class="nl" href="${racineRel}${lienCourant}"`, `class="nl" href="${racineRel}${lienCourant}" aria-current="page"`);
    const extra = /\{\{actualites\.liste\}\}/.test(contenu) ? [actus.itemList] : [];
    const html = remplir(squelette, {
      ...valeurs, titre: esc(meta.titre), description: esc(meta.description), url: urlCanonique(chemin), "og.type": meta.og_type || "website",
      jsonld: jsonld(meta, chemin, corps, extra), entete: tete.trim(), pied: remplir(pied, valeurs).trim(), contenu: corps
    });
    return { chemin, html };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const pages = construire(racine);
  for (const { chemin, html } of pages) {
    fs.mkdirSync(path.dirname(path.join(racine, chemin)), { recursive: true });
    fs.writeFileSync(path.join(racine, chemin), html);
  }
  console.log(pages.length + " pages du site générées");
}
