import { db as defaultDb, type DB } from "@/db/client";

// Toutes les fonctions repository acceptent une DB injectable (tests PGlite) avec repli
// sur le client par defaut. Aucune logique metier ici — acces DB uniquement.
export { defaultDb, type DB };
