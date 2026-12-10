// Calculs purs des séances à proposer, testés sans DOM sur le document réel du banc. ROUGE=1 fausse une attente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seanceLisible, seancesTriees, filtrerSeances, comptes, lienGeste, liensGestes, texteSeance, RECHERCHE_VIDEO } from "../src/js/calculs-seances.js";

const ROUGE = process.env.ROUGE === "1";
const reelle = { id: "dos-denteles", ...JSON.parse(readFileSync(new URL("../banc/seance-externe-dos-denteles.json", import.meta.url), "utf8")) };

test("lecture : titre et blocs obligatoires, le reste facultatif, un exercice n'existe que par son nom", () => {
  assert.equal(seanceLisible({ id: "a", blocs: [] }), null, "sans titre");
  assert.equal(seanceLisible({ id: "a", titre: "T" }), null, "sans blocs");
  const s = seanceLisible({ id: "a", titre: " T ", blocs: [{ ex: [{ n: "Planche" }, { series: "3 × 10" }, null] }], note: "", questions: [{}] });
  assert.deepEqual(s.blocs[0].ex, [{ n: "Planche", numero: 1 }]);
  assert.equal(s.titre, "T");
  assert.equal("note" in s, false, "une note vide ne s'affiche pas");
  assert.deepEqual(s.questions, []);
});

test("séance réelle : neuf exercices numérotés hors échauffement, 28 séries, dix liens « Voir le geste »", () => {
  const s = seanceLisible(reelle);
  assert.deepEqual(comptes(s), { exercices: ROUGE ? 10 : 9, series: 28 });
  assert.equal(s.blocs[0].echauffement, true);
  assert.equal(s.blocs[0].ex[0].numero, undefined);
  assert.equal(s.blocs[4].ex[0].numero, 9);
  assert.equal(liensGestes(s).length, 10);
  assert.equal(lienGeste("face pull poulie corde exécution"), RECHERCHE_VIDEO + "face%20pull%20poulie%20corde%20ex%C3%A9cution");
  assert.equal(lienGeste("  "), null);
});

test("liste : la plus récente d'abord (date ou horodatage), recherche sans accents sur le titre et « pour qui »", () => {
  const docs = [{ id: "a", titre: "Ancienne", blocs: [], creeA: "2026-01-01" }, { id: "b", titre: "Récente", pour: "Amie débutante", blocs: [], creeA: Date.parse("2026-12-01T10:00:00Z") },
    { id: "c", titre: "Sans date", blocs: [] }, { id: "x", blocs: [] }];
  const triees = seancesTriees(docs);
  assert.deepEqual(triees.map(s => s.id), ["b", "a", "c"]);
  assert.deepEqual(filtrerSeances(triees, "DEBUT").map(s => s.id), ["b"]);
  assert.deepEqual(filtrerSeances(triees, "recente").map(s => s.id), ["b"]);
  assert.equal(filtrerSeances(triees, "").length, 3);
});

test("texte copié : titre, conseil principal avant les blocs, exercices numérotés, liens en clair, sans « pour qui »", () => {
  const t = texteSeance(seanceLisible(reelle));
  assert.ok(t.startsWith("Dos et dentelés : séance haut du corps\nDurée : 1 h 30 environ"));
  assert.ok(t.indexOf("LA FOURCHETTE CHOISIT TA CHARGE") < t.indexOf("ÉCHAUFFEMENT"));
  assert.ok(t.includes("1. Tirage vertical, prise large · 4 × 8 à 12 · repos 90 s\nTravaille : le grand dorsal"));
  assert.ok(t.includes("Progresser : quand toutes tes séries arrivent en haut de la fourchette"));
  assert.equal((t.match(/Voir le geste : https:\/\//g) || []).length, 10);
  assert.ok(!t.includes("Amie"));
});
