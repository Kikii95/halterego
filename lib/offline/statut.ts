// Ce que la file fait d'une réponse du serveur. Partagé avec public/sw.js (logique recopiée là-bas).
// 401 (session), 408, 429 et 5xx : on garde et on s'arrête, pour rejouer dans l'ordre plus tard.
// Tout autre 4xx est un refus définitif (saisie invalide, séance inconnue) : on retire, sinon la file bloque.
export function refusDefinitif(status: number): boolean {
  return status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
}
