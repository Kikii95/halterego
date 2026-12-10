// Données de test de la nutrition et du poids (cahier § 3 : meals, stock, weights), déterministes, pour le banc seulement.
// Jeu typique : trois semaines de repas (deux jours sans rien), un stock de douze produits, des pesées de trois semaines.
// Jeu de gros volume : cent fois plus (repas sur 500 jours, 300 produits, 450 pesées).
const MENU = [
  ["Petit-déj", "Flocons d'avoine, lait, banane", 620, 24], ["Petit-déj", "Pain complet, beurre de cacahuète, œufs", 540, 27],
  ["Midi", "Poulet, riz basmati, haricots verts", 840, 52], ["Midi", "Pâtes complètes, thon, tomates", 780, 44], ["Midi", "Steak haché 5 %, pommes de terre, salade", 820, 46],
  ["Collation", "Skyr et amandes", 310, 21], ["Collation", "Shaker whey, banane", 280, 27],
  ["Soir", "Saumon, quinoa, brocolis", 720, 41], ["Soir", "Omelette, pain, fromage blanc", 640, 39], ["Soir", "Chili sin carne, riz", 690, 28],
];
const STOCK = [
  ["Riz basmati", "1 kg", "Féculents", 350, 8], ["Flocons d'avoine", "500 g", "Féculents", 372, 13.5], ["Pâtes complètes", "2 paquets", "Féculents", 352, 13],
  ["Blanc de poulet", "600 g", "Protéines", 110, 23], ["Œufs", "12", "Protéines", 78, 6.3, "œuf"], ["Thon au naturel", "4 boîtes", "Protéines", 116, 26],
  ["Skyr nature", "4 pots", "Produits laitiers", 63, 11], ["Lait demi-écrémé", "2 L", "Produits laitiers", 46, 3.3],
  ["Bananes", "6", "Fruits & légumes", 89, 1.1], ["Brocolis surgelés", "1 kg", "Fruits & légumes"], ["Beurre de cacahuète", "1 pot", "Épicerie", 588, 25], ["Whey vanille", "1 kg", "Snacks & boissons", 380, 78],
];

export function repasTypiques(ecrire, ms, jours) {
  const sautes = new Set([4, 11]);
  jours.forEach((jour, i) => {
    if (sautes.has(i)) return;
    const choix = [MENU[i % 2], MENU[2 + (i % 3)], ...(i % 3 ? [MENU[5 + (i % 2)]] : []), MENU[7 + (i % 3)]];
    choix.forEach(([slot, name, kcal, prot], k) => {
      const ts = ms(jour, ["08:00", "12:30", "16:30", "20:00"][Math.min(k, 3)]) + k;
      ecrire("meals", "m" + ts, { date: jour, name, kcal: kcal + ((i * 37) % 90) - 40, prot, slot, ts });
    });
  });
}

export function stockTypique(ecrire, fois = 1) {
  for (let n = 0; n < fois; n++) {
    STOCK.forEach(([name, qty, cat, kcal, prot, unit], i) => {
      const d = { name: fois > 1 ? `${name} ${n + 1}` : name, qty, cat };
      if (kcal != null) d.kcal = kcal;
      if (prot != null) d.prot = prot;
      if (unit) d.unit = unit;
      ecrire("stock", `s${n * STOCK.length + i + 1}`, d);
    });
  }
}

export function pesees(ecrire, ms, jours, depart) {
  jours.forEach((jour, i) => {
    if (i % 7 === 2 || i % 7 === 5) return;
    const kg = Math.round((depart + i * 0.035 + Math.sin(i * 1.7) * 0.3) * 10) / 10;
    ecrire("weights", "w" + jour, { date: jour, kg, ts: ms(jour, "07:30") });
  });
}

export function joursAvant(fin, n) {
  const t = Date.parse(fin + "T12:00:00Z");
  return Array.from({ length: n }, (_, i) => new Date(t - (n - i) * 86400000).toISOString().slice(0, 10));
}
