import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { dateFr, appliquer, dateDonnees } from "../../scripts/date-maj.mjs";

test("dateFr : format français, sans zéro initial", () => {
  assert.equal(dateFr("2026-12-07"), "7 décembre 2026");
  assert.equal(dateFr("2027-02-15"), "15 février 2027");
  assert.throws(() => dateFr("7/12/2026"));
});

test("appliquer : texte visible, attribut datetime et dateModified du JSON-LD", () => {
  const page = fs.readFileSync(new URL("../../radar-des-dependances.html", import.meta.url), "utf8");
  const neuf = appliquer(page, "2027-01-03");
  assert.match(neuf, /<!-- debut:maj --><time datetime="2027-01-03">3 janvier 2027<\/time><!-- fin:maj -->/);
  assert.match(neuf, /"dateModified": "2027-01-03"/);
  // une seule date de modification, lue telle quelle dans le JSON-LD de la page
  const jl = JSON.parse(neuf.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const pages = jl["@graph"].filter((x) => x["@type"] === "WebPage");
  assert.equal(pages.length, 1);
  assert.equal(pages[0].dateModified, "2027-01-03");
  assert.equal((neuf.match(/"dateModified"/g) || []).length, 1);
});

test("dateDonnees : date ISO du dernier commit sur data/, ou null hors dépôt", () => {
  const d = dateDonnees(new URL("../..", import.meta.url).pathname);
  assert.ok(d === null || /^\d{4}-\d{2}-\d{2}$/.test(d), d);
  assert.equal(dateDonnees("/"), null);
});
