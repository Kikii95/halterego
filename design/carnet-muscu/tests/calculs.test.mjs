// Calculs purs de la séance et de la nutrition, testés sans DOM. ROUGE=1 fausse une attente pour voir le banc échouer.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  programmesActifs, catalogue, etapes, etapeCourante, progression, derniereFois, resumeSeries, conseil, repsRetenues,
  reposApres, forceMax, semaine, vueOuverture, choisirProgramme, lundiDe, jourDe, jourValide, prochaineSeance,
} from "../src/js/calculs.js";
import {
  objectifDuJour, maintenance, tendancePoids, repasRecents, macrosPour, totauxJour, creneauDeLHeure, repasDuJour, parCreneau, joursSuivis, moyennes,
  moisDeRepas, copiesDeVeille, repasDepuisStock, stockParCategorie, cibles,
} from "../src/js/calculs-nutrition.js";
import { seriesParMuscle, bilanSemaine, historiqueExercice, exercicesNotes, semainesPassees, moisDeSeances, courbePoids, dureeMinutes } from "../src/js/calculs-suivi.js";
import { PROGRAMMES_EMBARQUES as P } from "../src/js/programmes.js";

const ROUGE = process.env.ROUGE === "1";
const plan = { days: { 1: "jambes", 4: "bras", 6: "dospecs" } };
const serie = (kg, reps) => ({ kg, reps, done: true });

test("programmes : la base fait foi dès un document lisible, sinon les trois embarqués", () => {
  assert.equal(programmesActifs([]).source, "embarques");
  assert.deepEqual(programmesActifs([]).liste.map(p => p.cle), ["dospecs", "bras", "jambes"]);
  assert.equal(programmesActifs([{ id: "x", name: 3 }]).source, "embarques", "document illisible ignoré");
  const base = programmesActifs([{ id: "haut", name: "Haut", ordre: 1, ex: [{ id: "dc", n: "Développé", s: 3, lo: 6, hi: 10 }] }]);
  assert.equal(base.source, "base");
  assert.deepEqual(base.liste.map(p => p.cle), ["haut"]);
});

test("catalogue : variantes et anciens exercices restent connus pour l'historique", () => {
  const tous = catalogue(programmesActifs([]).liste);
  for (const id of ["trac", "row1", "ois", "rev", "lext", "planche", "crunch", "dipsb"]) assert.ok(tous[id], id);
});

test("étapes : superset tenu ensemble, numérotation d'origine, variante appliquée", () => {
  const e = etapes(P.bras, {});
  const ss = e.find(x => x.superset);
  assert.deepEqual(ss.items.map(i => i.e.id), ["incl", "nuque"]);
  assert.equal(e.find(x => x.cle === "dev").items[0].n, 1);
  assert.equal(etapes(P.bras, { latp: true }).find(x => x.cle === "latp").items[0].e.id, "lat");
});

test("étape courante : la première non finie, puis la suivante quand toutes ses séries sont validées", () => {
  const e = etapes(P.bras, {});
  const log = { sets: { warm: [{ done: true }], dev: [serie(8, 8), serie(8, 8), serie(8, 7), serie(8, 7)] } };
  assert.equal(etapeCourante(e, log, null).cle, "row1");
  assert.equal(etapeCourante(e, log, "dips").cle, "dips");
  assert.equal(progression(e, log).faites, ROUGE ? 99 : 5);
});

test("dernière fois, résumé et conseil de charge", () => {
  const logs = { a: { date: "2026-12-03", sets: { dev: [serie(8, 10), serie(8, 10), serie(8, 10), serie(8, 10)] } }, b: { date: "2026-12-10", sets: {} } };
  const d = derniereFois(logs, "dev", "2026-12-10", "b");
  assert.equal(d.id, "a");
  assert.equal(resumeSeries(P.bras.ex[3], d.series), "8 kg · 10-10-10-10");
  assert.equal(resumeSeries({ s: 2 }, [serie(12.5, 8), serie(10, 9)]), "12,5 kg × 8 · 10 kg × 9");
  assert.equal(conseil(P.bras.ex[3], d.series).ton, "monter");
  assert.equal(conseil(P.bras.ex[3], [serie(8, 5)]).ton, "sous");
  assert.equal(derniereFois(logs, "dev", "2026-12-01", "b"), null, "jamais une séance postérieure au jour affiché");
});

test("reps : la saisie, sinon l'indice s'il est un nombre ; repos d'origine", () => {
  assert.equal(repsRetenues("", "10"), 10);
  assert.equal(repsRetenues("", "8-12"), null);
  assert.equal(repsRetenues("9", "10"), 9);
  assert.equal(reposApres({ rest: 0 }, 1), null);
  assert.deepEqual(reposApres({ rest: 60, s: 3, n: "Curl" }, 3), { secondes: 90, libelle: "exo suivant", derniere: true });
  assert.equal(reposApres({ rest: 120, s: 4, n: "Dév" }, 4).secondes, 120);
  assert.equal(forceMax(60, 10), 80);
});

test("semaine : du lundi au dimanche, états faite, en cours, prévue, manquée, repos", () => {
  assert.equal(lundiDe("2026-12-10"), "2026-12-07");
  assert.equal(lundiDe("2026-12-13"), "2026-12-07");
  const logs = { x: { date: "2026-12-08", done: true }, y: { date: "2026-12-10", sets: {} } };
  const s = semaine("2026-12-10", logs, plan);
  assert.deepEqual(s.map(j => j.etat), ["manquee", "faite", "repos", "en-cours", "repos", "prevue", "repos"]);
  assert.deepEqual(prochaineSeance("2026-12-10", logs, plan), { jour: "2026-12-12", cle: "dospecs", dans: 2 });
});

test("vue d'ouverture et programme du jour", () => {
  assert.equal(vueOuverture("2026-12-10", {}, plan), "seance");
  assert.equal(vueOuverture("2026-12-09", {}, plan), "nutrition");
  assert.equal(vueOuverture("2026-12-10", { a: { date: "2026-12-10", done: true } }, plan), "nutrition");
  const liste = programmesActifs([]).liste;
  assert.equal(choisirProgramme({}, plan, "2026-12-10", liste, "bras"), "bras");
  assert.equal(choisirProgramme({ a: { date: "2026-12-10", session: "jambes" } }, plan, "2026-12-10", liste, "bras"), "jambes");
});

test("dates : jour de Paris, ISO strict", () => {
  assert.equal(jourDe(Date.parse("2026-12-10T23:30:00Z")), "2026-12-11");
  assert.equal(jourValide("2026-02-30"), false);
  assert.equal(jourValide("10/12/2026"), false);
});

test("nutrition : objectif du jour avec bonus de séance, maintenance, repère du poids", () => {
  const S = { kcal: 2700, prot: 130, bonus: 200, weight: 64, height: 180, age: 21 };
  const ctx = { aujourdHui: "2026-12-10", logs: {}, plan };
  assert.equal(objectifDuJour(S, "2026-12-10", ctx).kcal, 2900, "jeudi prévu");
  assert.equal(objectifDuJour(S, "2026-12-09", ctx).kcal, 2700, "mercredi sans séance");
  assert.equal(objectifDuJour(S, "2026-12-07", ctx).kcal, 2700, "séance prévue passée et non faite : pas de bonus");
  assert.equal(maintenance(S).valeur, 2410);
  assert.deepEqual(maintenance({ weight: 64 }).manquants, ["taille", "âge"]);
  const pesees = ["2026-12-01", "2026-12-02", "2026-12-03"].map(d => ({ date: d, kg: 64 })).concat(["2026-12-08", "2026-12-09", "2026-12-10"].map(d => ({ date: d, kg: 64.2 })));
  assert.equal(tendancePoids(pesees, "2026-12-10").repere.delta, 200);
  assert.equal(tendancePoids(pesees.slice(0, 4), "2026-12-10").repere, null);
  assert.equal(totauxJour([{ date: "2026-12-10", kcal: 500, prot: 30.5 }, { date: "2026-12-09", kcal: 900 }], "2026-12-10").prot, 30.5);
  assert.equal(repasRecents([{ name: "Skyr", ts: 1 }, { name: "skyr ", ts: 2 }, { name: "Riz", ts: 3 }])[0].fois, 2);
  assert.deepEqual(macrosPour({ kcal: 350, prot: 8 }, 150), { kcal: 525, prot: 12 });
});

const repas = (date, slot, kcal, ts, name = "R") => ({ id: "m" + ts, date, name, kcal, prot: 10, slot, ts });

test("nutrition (lot 2) : créneau de l'heure, tri par créneau, sept jours, mois, copier hier, stock", () => {
  assert.deepEqual([8, 12.5, 16, 21].map(creneauDeLHeure), ["Petit-déj", "Midi", "Collation", "Soir"]);
  const meals = [repas("2026-12-09", "Soir", 700, 5), repas("2026-12-09", "Petit-déj", 500, 9), repas("2026-12-09", "Goûter", 100, 1), repas("2026-11-02", "Midi", 800, 2)];
  assert.deepEqual(repasDuJour(meals, "2026-12-09").map(r => r.slot), ["Petit-déj", "Soir", "Goûter"]);
  assert.deepEqual(parCreneau(meals, "2026-12-09").map(g => g.slot), ["Petit-déj", "Midi", "Collation", "Soir", "Goûter"], "créneau inconnu gardé à la fin");
  const ctx = { aujourdHui: "2026-12-10", logs: {}, plan, S: { kcal: 2700, bonus: 200 } };
  const sept = joursSuivis(meals, 7, ctx);
  assert.equal(sept.length, 7); assert.equal(sept[6].jour, "2026-12-10"); assert.equal(sept[5].kcal, 1300); assert.equal(sept[6].objectif, 2900);
  assert.deepEqual(moyennes(sept), { kcal: 1300, prot: 30, suivis: 1, sur: 7 });
  assert.deepEqual(moisDeRepas(meals, "2026-12-04").map(m => m.mois), ["2026-11"]);
  const copies = copiesDeVeille(meals, "2026-12-09", "2026-12-10", 1000);
  assert.deepEqual(copies.map(c => c.id), ["m1000", "m1001", "m1002"]);
  assert.deepEqual(Object.keys(copies[0].data).sort(), ["date", "kcal", "name", "prot", "slot", "ts"]);
  assert.equal(copies[0].data.date, "2026-12-10");
  assert.deepEqual(repasDepuisStock({ name: "Œufs", kcal: 78, prot: 6.3, unit: "œuf" }, "3", { jour: "2026-12-10", slot: "Midi", ts: 7 }), { date: "2026-12-10", name: "Œufs · 3 œuf", kcal: 234, prot: 18.9, slot: "Midi", ts: 7 });
  assert.equal(repasDepuisStock({ name: "Brocolis" }, 200, { jour: "2026-12-10", slot: "Midi", ts: 7 }), null, "sans macros, pas de repas");
  const stock = [{ name: "Riz", cat: "Féculents" }, { name: "Pâtes", cat: "Féculents" }, { name: "Sel" }, { name: "Crème", cat: "Desserts" }];
  assert.deepEqual(stockParCategorie(stock, "").map(g => g.cat), ["Féculents", "Épicerie", "Desserts"]);
  assert.deepEqual(stockParCategorie(stock, "PATE")[0].produits.map(p => p.name), ["Pâtes"], "recherche sans accents ni casse");
  assert.deepEqual(cibles({ kcal: 2700, prot: 130, weight: 64, height: 180, age: 21 }), { maintenance: maintenance({ weight: 64, height: 180, age: 21 }), surplus: 290, protKg: ROUGE ? 0 : 2 });
});

const log = (date, session, sets, extra = {}) => ({ date, session, start: 0, sets, notes: "", swap: {}, ...extra });
test("suivi : séries par muscle, semaine, progression, huit semaines, historique, courbe du poids", () => {
  const cat = catalogue(programmesActifs([]).liste);
  const logs = {
    "2026-12-08_bras": log("2026-12-08", "bras", { dev: [serie(14, 10), serie(14, 9)], warm: [{ done: true }] }, { start: 1000, end: 1000 + 55 * 60000 }),
    "2026-12-01_bras": log("2026-12-01", "bras", { dev: [serie(12, 10)] }),
    "2026-11-03_bras": log("2026-11-03", "bras", { dev: [serie(16, 6)] }),
  };
  const m = seriesParMuscle([logs["2026-12-08_bras"]], cat);
  assert.equal(m.find(x => x.muscle === "Épaules").series, 2);
  assert.equal(m.find(x => x.muscle === "Épaules").zone, "sous");
  const b = bilanSemaine("2026-12-10", logs, plan, cat);
  assert.deepEqual([b.faites, b.prevues, b.series], [1, 3, 2], "l'échauffement à cocher ne compte pas comme série");
  const h = historiqueExercice(logs, "dev", cat.dev);
  assert.deepEqual(h.map(p => p.date), ["2026-12-08", "2026-12-01", "2026-11-03"]);
  assert.equal(h[0].kg, 14); assert.equal(Math.round(h[0].max * 10) / 10, 18.7); assert.equal(h[0].record, false); assert.equal(h[2].record, true, "16 kg × 6 reste la meilleure");
  assert.equal(Math.round(h[0].ecart * 10) / 10, 2.7);
  assert.deepEqual(exercicesNotes(logs, cat), ["dev"]);
  const w = semainesPassees("2026-12-10", logs, plan, 8);
  assert.deepEqual(w.slice(0, 2).map(x => [x.lundi, x.seances, x.prevues]), [["2026-12-07", 1, 3], ["2026-11-30", 1, 3]]);
  assert.equal(w[0].part, 1);
  const mois = moisDeSeances(logs, cat);
  assert.deepEqual(mois.map(x => [x.mois, x.seances.length]), [["2026-12", 2], ["2026-11", 1]]);
  assert.equal(dureeMinutes(logs["2026-12-08_bras"]), 55);
  assert.equal(dureeMinutes({ start: 1, end: 1 + 600 * 60000 }), null, "durée invraisemblable écartée");
  const c = courbePoids([{ date: "2026-12-01", kg: 64 }, { date: "2026-12-05", kg: 65 }, { date: "2026-12-10", kg: 64.5 }, { date: "2025-01-01", kg: 70 }], "2026-12-10", 56);
  assert.equal(c.points.length, 3, "pesée hors fenêtre écartée");
  assert.equal(c.points[0].x, 0); assert.equal(c.points[2].x, 1);
  assert.equal(c.points[1].moy, 64.5);
  assert.ok(c.points.every(p => p.y > 0 && p.y < 1));
  assert.deepEqual(courbePoids([], "2026-12-10", 56).points, []);
});
