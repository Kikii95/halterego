// Le numéro d'une série ajoutée à un exercice : le plus grand numéro existant + 1. Même calcul à l'écran et à l'envoi,
// qu'une série du milieu ait été retirée ou non.
export const prochainNumero = (series: readonly { numero: number }[]): number => Math.max(0, ...series.map((s) => s.numero)) + 1;
