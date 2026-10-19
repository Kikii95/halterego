#!/usr/bin/env bash
# Migration prod securisee : snapshot pg_dump -> confirmation typee -> drizzle-kit migrate.
# DSN direct (non-poole) lu depuis .env.neon (DATABASE_URL_UNPOOLED) ou l'environnement.
set -euo pipefail

if [[ -f .env.neon ]]; then
  set -a; source .env.neon; set +a
fi

DSN="${DATABASE_URL_UNPOOLED:-${DATABASE_URL:-}}"
if [[ -z "$DSN" ]]; then
  echo "[db:migrate:prod] DATABASE_URL_UNPOOLED/DATABASE_URL absent (.env.neon)." >&2
  exit 1
fi
if [[ "$DSN" == *"localhost"* || "$DSN" == *"127.0.0.1"* ]]; then
  echo "[db:migrate:prod] refus : DSN localhost — cette commande est reservee a la prod." >&2
  exit 1
fi

TS="$(date +%Y%m%d-%H%M%S)"
mkdir -p docs/artifacts/db-snapshots
SNAP="docs/artifacts/db-snapshots/prod-${TS}.sql"
echo "[db:migrate:prod] snapshot -> ${SNAP}"
pg_dump --no-owner --no-acl "$DSN" > "$SNAP"

echo ""
read -r -p 'Tape exactement "MIGRATE PROD" pour continuer : ' CONFIRM
if [[ "$CONFIRM" != "MIGRATE PROD" ]]; then
  echo "[db:migrate:prod] annule." >&2
  exit 1
fi

DATABASE_URL="$DSN" drizzle-kit migrate
echo "[db:migrate:prod] termine."
