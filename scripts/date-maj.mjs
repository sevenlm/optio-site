// Date de dernière mise à jour du radar : date du dernier commit qui touche data/*.json.
// Écrite dans radar-des-dependances.html (repère <!-- debut:maj --> et "dateModified" du JSON-LD).
// Lancé au déploiement (pages.yml) ; sans historique git, la page garde sa date.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { remplacerBloc } from "./landing.mjs";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// "2026-12-07" → "7 décembre 2026"
export function dateFr(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error("date ISO attendue : " + iso);
  return `${+m[3]} ${MOIS[+m[2] - 1]} ${m[1]}`;
}

export function appliquer(html, iso) {
  html = remplacerBloc(html, "maj", `<time datetime="${iso}">${dateFr(iso)}</time>`);
  return html.replace(/("dateModified": ")\d{4}-\d{2}-\d{2}(")/, `$1${iso}$2`);
}

export function dateDonnees(racine) {
  try {
    const d = execFileSync("git", ["log", "-1", "--format=%cs", "--", "data"], { cwd: racine, encoding: "utf8" }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  } catch { return null; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const iso = dateDonnees(racine);
  if (!iso) { console.log("Pas d’historique git : date inchangée"); process.exit(0); }
  const fichier = path.join(racine, "radar-des-dependances.html");
  fs.writeFileSync(fichier, appliquer(fs.readFileSync(fichier, "utf8"), iso));
  console.log("Dernière mise à jour : " + dateFr(iso));
}
