# ADR-0004 — Connecteur MCP distant pour Claude (jeton fixe, couches, outils, preuve d'abord)

Date : 10/12/2026 · Statut : accepté

## Contexte

Le 10/12/2026, Killian décide qu'HaltèrEgo remplacera la page Artifact « Carnet Muscu ». Claude (claude.ai sur le web
et surtout l'appli du téléphone) doit lire et écrire dans HaltèrEgo par un **connecteur MCP distant** ajouté dans
claude.ai. Une seule base, aucune synchro dans les deux sens. Il faut **prouver** que le connecteur répond depuis l'appli
du téléphone avant de construire le reste.

Faits qui cadrent la décision (lus le 10/12/2026) :
- Transport Streamable HTTP, HTTPS sur 443, IPv4 ; une redirection vers un autre hôte perd l'en-tête `Authorization` (§ 2, § 4).
- Trois modes d'authentification : aucune, OAuth (DCR ou CIMD, PKCE S256), jeton fixe en en-tête ; le jeton fixe est
  ouvert aux connecteurs personnalisés de tous les forfaits ; l'authentification ne se modifie pas après l'ajout (§ 3).
- `mcp-handler` « does not issue tokens or run an authorization server » ; rien ne dit que next-auth v5 sait jouer
  serveur d'autorisation OAuth (§ 5).
- Limites : résultat d'outil ~150 000 caractères, appel d'outil 240 s ; délai d'`initialize` non chiffré (§ 4).
- Données de santé (RGPD art. 9), application mono-utilisateur (ADR-0002), aucune inscription publique.

Existant du dépôt sur lequel la décision s'appuie :
- `proxy.ts:6-14` liste les préfixes publics ; `proxy.ts:34` renvoie 401 JSON à toute `/api/*` sans cookie de session ;
  `proxy.ts:4-5` : la grille du proxy ne lit que la présence du cookie, la vérification réelle est côté serveur.
  Next 16 : le proxy tourne en Node.js et `runtime` y est interdit (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:223`) ;
  un matcher qui exclut un chemin retire toute couverture du proxy sur ce chemin (même fichier, `:217-219`).
- Route handlers : `GET`, `POST`, `DELETE`… exportés depuis `route.ts` (`.../03-file-conventions/route.md:24-40`) ;
  `maxDuration` par segment (`.../02-route-segment-config/maxDuration.md:6-13`).
- Couches : `app/**` n'importe ni `@/db`, ni `drizzle-orm`, ni `postgres`, ni les repositories (`eslint.config.mjs:43-65`).
  Adaptateur de transport existant au même rang que le futur handler MCP : `lib/server/ecriture-api.ts:24-42`
  (auth, consentement, appel du service, traduction des `AppError`).
- Les services d'écriture prennent déjà `(accountId, saisie: unknown)` et valident par Zod :
  `journal-ecriture.service.ts:42,99`, `seance-ecriture.service.ts:45,60`. Idempotence en base :
  `journal.repo.ts:19` (ligne de repas, `onConflictDoNothing` sur l'id), `journal.repo.ts:65` (une pesée par jour),
  `seance.repo.ts:36,51` (séance et série par id).
- Compte : `core/settings.ts:11` (`ownerEmail`), `account.repo.ts:9` (`findByEmail`) ; consentement bloquant
  `consent.service.ts:21` ; finalités `core/constants.ts:202-212` (enum en base `db/schema/enums.ts:4`).
- Démarrage fail-closed : `lib/env/required.ts:4` (`DATABASE_URL`, `AUTH_SECRET` seulement) ; fonction dormante tant
  qu'une variable manque : `core/settings.ts:17` (`isPushConfigured`).
- Politique : `app/privacy/page.tsx:67-71` (« Aucun tiers ») et `:74-77` (hébergement UE).

## Décision

### 1. Authentification : jeton fixe en en-tête, pour la preuve **et** pour la cible

- **Forme du secret** : préfixe `hego_mcp_` + 32 octets aléatoires en base64url (256 bits). Le préfixe rend le jeton
  repérable par `pnpm secrets:scan`.
- **Stockage** : Vercel ne garde que l'**empreinte** sha256 (hex, 64 caractères) dans `MCP_TOKEN_SHA256`, comme
  `OWNER_SETUP_HASH` (ADR-0002). Le jeton lui-même n'existe que dans `~/.config/halterego/mcp-jeton` (600) et dans
  claude.ai (qui ne le réaffiche pas, faits § 3).
- **Comparaison** : sha256 du jeton reçu, puis `crypto.timingSafeEqual` entre les deux empreintes de 32 octets (longueurs
  toujours égales, donc pas de fuite par la longueur). Schéma accepté : `Bearer` exactement, un seul espace.
- **Sans variable, ou valeur mal formée** (pas 64 hex) : le connecteur est **désactivé**, chaque requête reçoit
  `503 {"error":"connecteur désactivé"}` sans toucher la base ; une ligne `warn` au premier appel. L'application, elle,
  démarre : la variable n'entre **pas** dans `REQUIRED_IN_PRODUCTION`, même patron que le push dormant (`core/settings.ts:17`).
  Absence = porte fermée, jamais porte ouverte.
- **Rotation** : `pnpm mcp:token` (nouveau jeton, nouvelle empreinte) → remplacer `MCP_TOKEN_SHA256` dans le tableau de
  bord → redéployer (une variable changée ne vaut que pour les déploiements suivants, non vérifié pour ce projet) →
  retirer puis réajouter le connecteur dans claude.ai (l'auth ne se modifie pas, faits § 3). Une seule empreinte active :
  la coupure de quelques minutes est acceptée pour un seul utilisateur.
- **Révocation immédiate** : supprimer `MCP_TOKEN_SHA256` et redéployer (503 partout). « Disconnect » dans claude.ai ne
  révoque rien côté serveur.
- Réponse 401 : `WWW-Authenticate: Bearer realm="halterego"`, **sans** `resource_metadata` (on n'annonce pas d'OAuth
  qu'on ne sert pas).

Écarté : **OAuth** (DCR ou CIMD) — il faut écrire et maintenir un serveur d'autorisation (découverte, enregistrement,
PKCE, rotation des refresh tokens, audience), `mcp-handler` n'en fournit pas et next-auth n'en est pas un : beaucoup de
surface d'attaque pour un seul utilisateur. Rouvert seulement si le jeton fixe échoue sur le téléphone (§ 9) ou si
l'application s'ouvre à d'autres comptes (ADR-0002) ; un nouvel ADR remplacera alors celui-ci.
Écarté aussi : jeton dans l'URL (interdit par la spec, faits § 3) ; `withMcpAuth` de `mcp-handler` (prévu pour OAuth, il
ne porte ni le 503 « désactivé » ni le journal voulu ; notre garde fait 15 lignes).

### 2. Emplacement et couches

URL unique enregistrée dans claude.ai : `https://halterego.vercel.app/api/mcp` (domaine de prod exact, sans redirection).

| Couche | Fichier | Rôle |
|---|---|---|
| Route (≤ 20 l) | `app/api/mcp/route.ts` | exporte `GET`, `POST`, `DELETE` = `traiterMcp`, et `maxDuration` ; rien d'autre |
| Adaptateur MCP | `lib/server/mcp/handler.ts` | garde du jeton, `createMcpHandler`, journal d'accès, traduction des `AppError` en erreurs d'outil |
| Outils | `lib/server/mcp/outils/*.ts` | une famille par fichier (`ping.ts`, `lecture.ts`, `ecriture.ts`) ; chaque outil appelle **un** service |
| Réponses | `lib/server/mcp/reponse.ts` | sérialisation JSON compacte et garde de taille (§ 4) |
| Service | `lib/server/services/connecteur.service.ts` | `verifierJeton`, `origineAnthropic`, `compteDuConnecteur` (dépendances injectables) |
| Validation | `lib/validation/connecteur.ts` | schémas Zod des entrées d'outils |
| Repository | existants (`account.repo.ts`, `journal.repo.ts`, `seance.repo.ts`…) | seul accès à la base |

- `lib/server/mcp/**` n'importe jamais `@/db`, `drizzle-orm`, `postgres` ni `@/lib/server/repositories` : on étend la
  règle `no-restricted-imports` de `eslint.config.mjs:43-65` à `files: ["app/**/*.{ts,tsx}", "lib/server/mcp/**/*.ts"]`.
- **Proxy** : ajouter `"/api/mcp"` à `PUBLIC_PREFIXES` (`proxy.ts:6-14`). `isPublic` compare le chemin exact ou le
  préfixe suivi de `/` (`proxy.ts:17`) : `/api/mcpx` reste couvert ; sous `/api/mcp/` il n'existe aucune autre route.
  La porte réelle est la garde du jeton dans l'adaptateur, comme `auth()` l'est pour les autres routes.
  Écarté : exclure le chemin dans le `matcher` (`proxy.ts:41-43`) — expression régulière plus fragile, et la liste
  des préfixes publics est la convention déjà lue par tous.

### 3. Compte

Le connecteur agit pour le compte dont l'adresse est `OWNER_EMAIL` : `compteDuConnecteur()` lit `settings.ownerEmail`
(`core/settings.ts:11`) puis `accountRepository.findByEmail` (`account.repo.ts:9`), garde l'id en mémoire de l'instance,
et vérifie le consentement (§ 6) à chaque appel d'un outil de données. Aucun outil ne reçoit d'identifiant de compte ;
`clientInfo` n'est jamais lu pour autoriser (faits § 7). `OWNER_EMAIL` vide ou compte absent : outils de données en
erreur « compte introuvable », `ping` répond toujours.
Écarté : une variable `MCP_ACCOUNT_ID` (seconde source de vérité, uuid recopié à la main) ; « la seule ligne de
`user_account` » (casse le jour où le schéma sert à deux comptes, ADR-0002 garde `account_id` partout).

### 4. Outils de la version 1

Règles communes :
- Noms en `snake_case` français, préfixe de famille : `lire_*` (lecture), `noter_*` / `ajouter_*` / `terminer_*` (écriture).
  Annotations MCP : `readOnlyHint: true` sur les lectures, `idempotentHint: true` et `destructiveHint: false` sur les
  écritures (affichage de ces annotations par claude.ai : non vérifié).
- Entrées validées par Zod dans `lib/validation/connecteur.ts`, puis le service revalide comme pour l'API (`lire(...)`).
- **Idempotence** : chaque écriture qui crée une ligne reçoit une `cle` choisie par Claude (1 à 64 caractères
  `[a-z0-9-]`, ex. `2026-12-10-midi-1`) ; le service en dérive l'uuid : sha256(`accountId|outil|cle`) mis au format
  uuid v8 (RFC 9562). Rejouer la même clé ne crée rien grâce aux `onConflictDoNothing` existants. Acceptation de la v8 par
  `z.uuid()` de Zod 4 : non vérifiée, test exigé. Écarté : faire produire un uuid v4 par Claude (bits de version souvent
  faux, aucune garantie qu'il le réutilise au nouvel essai).
- **Aucun outil de suppression en v1** : une injection de prompt ne peut pas effacer ; corriger ou supprimer se fait dans l'appli.
- **Réponses bornées** : JSON compact ; pagination par curseur opaque, `limite` 20 par défaut, 50 au plus ; fenêtre de
  dates de 31 jours au plus ; si la réponse sérialisée dépasse `CONNECTEUR.REPONSE_MAX_CARACTERES` (100 000, marge d'un
  tiers sous ~150 000), l'outil renvoie une erreur « réduis la période » au lieu de tronquer en silence.

| Outil | Famille | Service appelé | Prêt sur l'existant ? |
|---|---|---|---|
| `ping` | lecture, sans donnée | aucun (ne touche pas la base) | oui (lot de preuve) |
| `lire_journee` (`jour?`) | lecture | `getJournee` `journal.service.ts:77` | oui |
| `lire_etat_seance` | lecture | `getEtatSeance` `seance.service.ts:86` | oui |
| `lire_seances` (`curseur?`, `limite?`) | lecture | `getHistorique` `seance.service.ts:125` | page fixe de 30 aujourd'hui (`:126`) : curseur à ajouter au service et au repository |
| `lire_seance` (`id`) | lecture | `getDetailSeance` `seance.service.ts:148` | oui |
| `lire_bilan` | lecture | `getBilan` `bilan.service.ts:78` | oui |
| `lire_pesees` (`du`, `au`) | lecture | service de lecture à créer sur `journal.repo` | non (S) |
| `chercher_aliment` (`requete`) | lecture | `rechercherAliments` `aliments.service.ts:25` | oui (requis pour `ajouter_repas`) |
| `noter_pesee` (`jour`, `poidsKg`) | écriture | `enregistrerPesee` `journal-ecriture.service.ts:99` | oui (une par jour, upsert) |
| `ajouter_repas` (`cle`, `jour`, `repas`, `source`, `ref`, `quantiteG`) | écriture | `ajouterLigne` `journal-ecriture.service.ts:42` | oui |
| `noter_serie` (`cle_seance`, `cle_serie`, …) | écriture | `enregistrerSerie` `seance-ecriture.service.ts:45` | oui, programmes du code seulement (`lib/validation/seance.ts:13`) |
| `terminer_seance` (`cle_seance`, `finA`) | écriture | `terminerSeance` `seance-ecriture.service.ts:60` | oui |

Après l'ADR-0005 (modèle de la parité, traité à part) et ses lots, sans nouvel ADR : `ajouter_repas_libre` (kcal et
protéines sans aliment, ADR-0005 point 4), `noter_note_seance` (point 6), `lire_programmes` / `ecrire_programme`
(programmes personnels, point 1 ; `noter_serie` suit alors le nouveau `programmeId`), `lire_seances_a_proposer` /
`ecrire_seance_a_proposer` (point 7). L'import unique ne passe **pas** par le connecteur en v1 ; son emplacement est
tranché par l'ADR-0005 (point 8).

### 5. Protection

- **Aucune limitation de débit applicative en v1.** Le jeton de 256 bits rend la force brute impossible ; un compteur
  d'échecs en base (`throttle.service.ts`) réveillerait Neon à chaque sonde d'un robot et consommerait le quota de
  calcul gratuit. Le refus 401 se fait **avant** tout accès à la base. Une règle de débit WAF Vercel sur `/api/mcp` est
  permise si elle est gratuite sur le forfait du projet (non vérifié) ; si elle coûte, on s'en passe.
- **Journal d'accès** : une ligne JSON par requête par `core/logger.ts` : `evt: "mcp"`, `methode` JSON-RPC, `outil`,
  `statut`, `dureeMs`, `origineAnthropic` (booléen). **Jamais** d'argument, de résultat, d'en-tête ni d'adresse IP
  complète. Rétention : celle des journaux Vercel ; aucune table (rien à ajouter à l'export ni à l'effacement).
- **Plages d'adresses d'Anthropic** (`160.79.104.0/21`, `153.61.208.0/20`) : **journalisées, jamais filtrantes**.
  Fragile : les plages ont déjà changé (anciennes `34.162.x` abandonnées, faits § 4) et un blocage casserait le
  connecteur en silence ; le jeton suffit. Elles servent de preuve (§ 8).
- **Deployment Protection** : elle ne doit pas couvrir le domaine de production (sinon 401 de Vercel avant l'appli,
  faits § 5) ; réglage actuel du projet : non vérifié, contrôlé à l'étape 2 de la preuve. Les URL de préversion restent
  protégées et ne sont jamais enregistrées dans claude.ai.
- **Dans claude.ai** : les outils d'écriture en « Needs approval », jamais « Always allow » ; en mode Research, couper le
  connecteur (faits § 7).

### 6. RGPD

Envoyer des données de santé dans une conversation Claude est un **nouveau destinataire** (Anthropic), hors de l'UE
(localisation non vérifiée), et rend fausses deux phrases de la politique (`app/privacy/page.tsx:67-71` et `:74-77`).
Avant le **premier outil qui lit ou écrit une donnée** (pas avant `ping`) :
- **Consentement** : nouvelle finalité `claude_connector` dans `CONSENT_PURPOSES` (`core/constants.ts:202`) et dans
  l'enum `consent_purpose` (`db/schema/enums.ts:4`, migration additive d'ajout de valeur, numérotée à la suite de celles de
  l'ADR-0005) ; `CONSENT_POLICY_VERSION` relevée (`core/constants.ts:212`). Désactivée par défaut, retirable dans
  Réglages > Confidentialité. Sans elle, tout outil de données répond « consentement requis » ; `ping` reste permis.
- **`app/privacy`** : nouvelle section « Connecteur Claude » (ce qui part : les données que Claude demande dans une
  conversation ; à qui : Anthropic, conservation selon les réglages du compte Claude ; comment couper : retirer le
  consentement, déconnecter le connecteur, supprimer `MCP_TOKEN_SHA256`) ; la section « Aucun tiers » devient « Aucun
  tiers sans ton accord ».
- **Export** : rien de neuf à exporter (aucune table ajoutée) ; l'historique des consentements, qui porte la nouvelle
  finalité, y figure déjà (contenu exact de l'export : non vérifié). **Effacement** : effacer les données vide aussi ce
  que lit le connecteur ; supprimer le compte rend `compteDuConnecteur` introuvable. Ce qui a déjà été envoyé dans une
  conversation Claude s'efface côté claude.ai, pas par HaltèrEgo : la politique le dit.

### 7. Démarrage à froid

Aucune chauffe planifiée : le forfait Hobby n'a qu'un cron par jour et un cron fréquent épuise le quota gratuit de Neon.
À la place :
- `initialize`, `tools/list` et `ping` ne touchent **jamais** la base ; seul l'appel d'un outil de données réveille
  Neon, avec 240 s de marge côté Claude (faits § 4).
- `export const maxDuration = 60` sur la route (`CONNECTEUR.DUREE_MAX_S`) : bien au-delà d'un réveil, bien en deçà des 240 s.
- La preuve mesure un premier appel après au moins 10 minutes sans trafic. Région des fonctions Vercel face à la base
  Neon de Francfort : non vérifiée, à lire dans le tableau de bord (une fonction en `iad1` ajoute de la latence à chaque requête).

## Lot de preuve (à confier tel quel au développeur back)

Un seul outil, `ping`, sans aucune donnée, protégé par le jeton. Branche `feat/mcp-preuve`.

**Dépendances** (versions épinglées, relues le 10/12/2026) : `mcp-handler@2.5.0`, `@modelcontextprotocol/server@2.5.0`.
`zod` est déjà en `^4.4.3` (`package.json:57`). `pnpm install` ne doit afficher aucun avertissement de dépendance pair
(compatibilité avec Next 16.2.9 : non vérifiée, l'avertissement le dira).

**Fichiers**
| Fichier | Contenu attendu |
|---|---|
| `app/api/mcp/route.ts` (créé) | ≤ 20 lignes : importe `traiterMcp` de `@/lib/server/mcp/handler`, exporte `GET`, `POST`, `DELETE` et `maxDuration = CONNECTEUR.DUREE_MAX_S` (valeur littérale si Next exige une constante analysable au build : le vérifier au `pnpm build`) |
| `lib/server/mcp/handler.ts` (créé) | `traiterMcp(req)` : `verifierJeton` → 503 / 401 / suite ; `createMcpHandler` (Streamable HTTP, sans état, `basePath` réglé pour `/api/mcp` selon le README de `mcp-handler@2` installé) ; une ligne de journal par requête (§ 5) |
| `lib/server/mcp/outils/ping.ts` (créé) | outil `ping`, sans entrée, `readOnlyHint: true` ; répond `pong · HaltèrEgo <version de package.json> · <horodatage ISO du serveur>` |
| `lib/server/services/connecteur.service.ts` (créé) | `verifierJeton(entete: string \| null, empreinte: string): "accepte" \| "absent" \| "refuse" \| "desactive"` (pur, sans base) ; `origineAnthropic(ip: string \| null): boolean` (pur) |
| `core/constants.ts` (modifié) | bloc `CONNECTEUR` : `PREFIXE_JETON: "hego_mcp_"`, `OCTETS_JETON: 32`, `EMPREINTE_HEX_LONGUEUR: 64`, `DUREE_MAX_S: 60`, `REPONSE_MAX_CARACTERES: 100_000`, `LIMITE_DEFAUT: 20`, `LIMITE_MAX: 50`, `FENETRE_MAX_JOURS: 31`, `CLE_MAX: 64`, `PLAGES_ANTHROPIC: ["160.79.104.0/21", "153.61.208.0/20"]`, `REALM: "halterego"` |
| `core/settings.ts` (modifié) | `mcpTokenSha256: (process.env.MCP_TOKEN_SHA256 ?? "").trim().toLowerCase()` |
| `proxy.ts` (modifié) | `"/api/mcp"` ajouté à `PUBLIC_PREFIXES` |
| `eslint.config.mjs` (modifié) | `no-restricted-imports` étendu à `lib/server/mcp/**/*.ts` |
| `scripts/mcp-token.mjs` (créé) + `package.json` script `mcp:token` | écrit le jeton dans `~/.config/halterego/mcp-jeton` (mode 600, dossier créé si besoin, refus d'écraser sans `--remplacer`), **n'affiche que l'empreinte** ; même patron que `scripts/owner-setup.mjs` |
| `.env.example`, `docs/DEPLOYMENT.md` (modifiés) | nom `MCP_TOKEN_SHA256` (sans valeur) ; section « Connecteur Claude » : création, rotation, révocation |
| `tests/unit/connecteur.test.ts` (créé) | `verifierJeton` : variable vide → `desactive` ; variable de 63 caractères ou non hex → `desactive` ; en-tête absent → `absent` ; `Basic …`, `Bearer` sans jeton, jeton voisin → `refuse` ; bon jeton → `accepte` ; casse de l'empreinte indifférente. `origineAnthropic` : bornes des deux plages, adresse voisine hors plage, IPv6 → faux |
| `tests/integration/mcp-route.test.ts` (créé) | appelle le `POST` exporté avec des `Request` (en-têtes `content-type: application/json`, `accept: application/json, text/event-stream`), jeton de test injecté par la variable : sans en-tête → **401** + `WWW-Authenticate: Bearer realm="halterego"` ; mauvais jeton → **401** ; variable absente → **503** ; bon jeton + `initialize` → **200** ; bon jeton + `tools/list` → **exactement** `["ping"]` ; bon jeton + `tools/call ping` → texte qui commence par `pong · HaltèrEgo` ; aucun de ces appels n'ouvre de connexion à la base (client non initialisé) |

**Variables d'environnement** : `MCP_TOKEN_SHA256` seulement (Production, Sensitive). Posée par Killian dans le tableau
de bord Vercel ; jamais en ligne de commande, jamais dans une transcription.

**Critère de fin du lot** : `pnpm verify` vert (build, lint 0 avertissement, typecheck, tests, scan des secrets).

**Étapes de la preuve**
| # | Qui | Geste |
|---|---|---|
| 1 | Développeur back | Le lot ci-dessus sur `feat/mcp-preuve`, `pnpm verify` vert, puis rend la main |
| 2 | Killian | Dans **son** terminal : `pnpm mcp:token` ; colle l'empreinte affichée dans Vercel > Settings > Environment Variables > `MCP_TOKEN_SHA256` (Production, Sensitive). Vérifie dans Settings > Deployment Protection que le domaine de production n'est pas protégé |
| 3 | Session | Merge dans `main` (= déploiement de prod), une vérification après une minute : `curl -s https://halterego.vercel.app/api/health` → `ok`, et un `POST` sans jeton sur `/api/mcp` (`tools/list`) → `401`. Aucun appel avec le jeton depuis la session |
| 4 | Killian, claude.ai web | Customize > Connectors > Add custom connector : nom « HaltèrEgo », URL `https://halterego.vercel.app/api/mcp`, en-tête `Authorization`, valeur `Bearer ` + le contenu de `~/.config/halterego/mcp-jeton` ; Add, puis Connect. La fiche montre l'outil `ping` sous Tool permissions. Dans un chat web : « appelle l'outil ping de HaltèrEgo » |
| 5 | Killian, iPhone | Au moins 10 minutes plus tard, sans autre trafic : appli Claude, nouveau chat, menu +, activer HaltèrEgo, même demande, « Allow once ». Noter l'heure |
| 6 | Session | Journaux Vercel de `/api/mcp` à l'heure notée : une ligne `evt: "mcp"`, `outil: "ping"`, `statut: 200`, `origineAnthropic: true` ; relever `dureeMs` du premier appel |

**« Prouvé »** quand, à l'étape 5, l'appli du téléphone affiche le texte `pong · HaltèrEgo …` avec un horodatage du
serveur postérieur au début du test, **et** que la ligne de journal correspondante existe (étape 6). Le web seul ne
prouve rien du téléphone. Le reste des outils (§ 4) ne démarre qu'après ce constat.

## Si la preuve échoue sur le téléphone

1. Lire le journal : aucune requête → problème du client (connecteur non activé dans la conversation, appli pas à jour) ;
   401 → en-tête perdu (URL ou redirection) ; 503 → variable absente. Corriger et rejouer une fois.
2. Si le web marche et le téléphone ne voit jamais l'outil : essayer claude.ai dans Safari sur le téléphone (même
   connecteur) ; si cela suffit à Killian, on continue ainsi.
3. Sinon, on ne construit pas les autres outils : le carnet reste l'outil du téléphone et la bascule revient à Killian ;
   un éventuel passage à OAuth fera l'objet d'un nouvel ADR qui remplacera celui-ci.

## Écarts constatés à l'implémentation du lot de preuve

- `mcp-handler@2.5.0` n'a plus de `basePath` ni de `maxDuration` en option : il sert toute requête reçue, sans lire le
  chemin ; l'URL est celle de la route. `GET` et `DELETE` répondent 405 une fois le jeton accepté (service sans état).
- `maxDuration` est un littéral (`60`) dans `app/api/mcp/route.ts` : Next lit ce réglage de segment à l'analyse du
  fichier, il ne suit pas une constante importée. `CONNECTEUR.DUREE_MAX_S` reste la valeur de référence.
- `HALTEREGO_CONFIG_DIR` change le dossier du jeton pour les essais de `pnpm mcp:token`.

## Conséquences

- Une seconde porte vers les données, indépendante de la session next-auth : sa clé est un jeton de 256 bits dont seule
  l'empreinte vit sur Vercel. Fuite du jeton = accès complet en lecture et aux écritures de la v1 jusqu'à la révocation
  (compromis accepté pour un seul utilisateur, plutôt qu'un serveur OAuth à maintenir).
- Pas de chauffe ni de limitation de débit : un premier appel de données peut prendre quelques secondes (réveil de Neon).
- Les outils réutilisent les services existants : une règle métier changée vaut pour l'appli et pour Claude à la fois.
- Aucun nouveau service payant ; aucune rupture de compatibilité. Le RGPD gagne une finalité et une section avant tout
  outil de données.
- Les outils qui dépendent du modèle de la parité suivent l'ADR-0005 et ne demandent pas de nouvel ADR.

## Plan de mise en œuvre

1. Lot de preuve (ci-dessus) et constat « prouvé ».
2. Consentement `claude_connector`, section de `app/privacy`, version de politique relevée.
3. Outils de lecture prêts sur l'existant, curseur de `getHistorique`, `lire_pesees`.
4. Outils d'écriture prêts sur l'existant (`noter_pesee`, `ajouter_repas`, `noter_serie`, `terminer_seance`), dérivation
   des uuid par clé.
5. Outils qui dépendent de l'ADR-0005, au fil de ses lots.

## Alternatives écartées

| Point | Écarté | Pourquoi, en une ligne |
|---|---|---|
| Authentification | OAuth DCR / CIMD | serveur d'autorisation à écrire et maintenir pour un seul utilisateur |
| Authentification | jeton en clair dans la variable | une fuite de la configuration Vercel donnerait le jeton ; l'empreinte ne le donne pas |
| Garde | `withMcpAuth` | prévue pour OAuth ; ni 503 « désactivé » ni journal maison |
| Proxy | exclusion par le `matcher` | regex fragile ; la liste des préfixes publics est la convention du dépôt |
| Compte | `MCP_ACCOUNT_ID` ou « la seule ligne » | seconde source de vérité, ou piège le jour d'un second compte |
| Idempotence | uuid v4 produit par Claude | bits de version peu fiables, réutilisation au nouvel essai non garantie |
| Débit | compteur d'échecs en base | réveille Neon à chaque sonde, inutile contre un jeton de 256 bits |
| Origine | filtrage par plages Anthropic | plages déjà changées une fois : panne silencieuse assurée |
| Démarrage à froid | cron de chauffe | un cron par jour en Hobby ; un cron fréquent épuise le quota gratuit de Neon |

## Preuve (10/12/2026)

- 22:13:45 : ajout du connecteur sur claude.ai (web), `initialize` 200 en 33 ms, `server/discover` 200, `tools/list` 200,
  origine Anthropic. Claude appelle `server/discover`, que cette décision ne citait pas ; le handler y répond seul.
- 22:25:24 : `tools/call ping` 200 en 7 ms depuis l'appli Claude de l'iPhone, origine Anthropic, plus de onze minutes
  après la requête précédente. Le texte `pong` s'est affiché dans l'appli. **Prouvé.**
- Le formulaire de claude.ai demande une méthode « Clé », le jeton seul, envoyé en tant que `Bearer` (et non un en-tête
  `Authorization` à remplir en entier).
- La protection de déploiement ne couvre pas le domaine de production (les refus viennent de l'appli).
- À ajouter au prochain lot : le verdict du jeton (`absent` ou `refuse`) dans la ligne de journal ; les cinq 401 des
  premiers essais ne disaient pas si la clé manquait ou était fausse. Région des fonctions : toujours non vérifiée.

## Outils livrés (14/12/2026)

Vingt et un outils sur `/api/mcp`, tous derrière la garde de consentement `claude_connector` (sauf `ping`) ; l'accès est journalisé
sans argument ni résultat. Sur un refus 401, la ligne `evt: "mcp"` porte `verdict` : `absent` (pas d'en-tête) ou `refuse`
(jeton faux) ; jamais le jeton ni son empreinte, sans accès à la base.

- Famille de base : `ping`.
- Lecture (`readOnlyHint`) : `lire_journee`, `lire_pesees`, `chercher_aliment`, `lire_bilan`, `lire_etat_seance`, `lire_seances`,
  `lire_seance`, `lire_programmes`, `lire_seances_a_proposer`, `lire_seance_a_proposer`.
- Écriture (`idempotentHint`, `destructiveHint: false`, aucune suppression) :

| Outil | Entrées | Rejeu |
|---|---|---|
| `noter_pesee` | `jour`, `poidsKg` | une pesée par jour : la nouvelle remplace |
| `ajouter_repas` | `cle`, `jour`, `repas`, `source`, `ref`, `quantiteG` | même clé = aucune ligne de plus, la ligne prend la dernière saisie (jour, créneau, quantité ; l'aliment déjà figé le reste), réponse `creee: false` |
| `ajouter_repas_libre` | `cle`, `jour`, `repas`, `nom`, `kcal`, `proteinesG` | idem : jour, créneau, nom, kcal et protéines suivent la dernière saisie |
| `noter_serie` | `cle_seance`, `cle_serie`, `programmeId` (code ou personnel), `jourId`, `debutA`, `exerciceId`, `position`, `numero`, `chargeKg`, `reps`, `faiteA` | même `cle_serie` = la série est corrigée, pas dupliquée ; la première série ouvre la séance |
| `terminer_seance` | `cle_seance`, `finA` | une séance déjà terminée garde sa fin |
| `noter_note_seance` | `cle_seance` ou `id`, `texte` | remplace les notes (dernière écriture gagne) |
| `ecrire_programme` | `id` (`perso-…`), `nom`, `description`, `seancesParSemaine`, `jours` | même `id` = jamais réécrit, `creee: false` |
| `ecrire_exercice_perso` | `id` (`perso-…`), `nom`, `primaires`, `secondaires`, `materiel`, `polyarticulaire`, `unite`, `aCocher` | même `id` = la fiche est remplacée (même état final), `creee: false` ; jamais d'exercice du code |
| `choisir_programme` | `programmeId` (du code ou personnel, voir `lire_programmes`) | le rejouer ne change rien ; un programme inconnu est refusé |
| `ecrire_seance_a_proposer` | `id`, `titre`, `contenu` | même `id` = fiche mise à jour, sans doublon |

Dérivation des uuid : sha256(`accountId|outil|cle`) mis au format v8, `z.uuid()` de Zod 4 l'accepte (test
`tests/unit/connecteur-cle.test.ts`). `outil` vaut `ajouter_repas`, `ajouter_repas_libre`, `noter_serie` pour une série, et `seance` pour
`cle_seance` : `noter_serie`, `terminer_seance` et `noter_note_seance` désignent ainsi la même séance. `ecrire_programme`,
`ecrire_exercice_perso` et `ecrire_seance_a_proposer` n'ont pas de `cle` : leur `id` en tient lieu.

**Dans claude.ai, régler les dix outils d'écriture en « Needs approval »** (jamais « Always allow »).
