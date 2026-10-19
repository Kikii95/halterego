#!/usr/bin/env bash
# Scan des secrets du working tree (gitleaks). Docker si le daemon repond, sinon le binaire local.
# Aucun des deux = echec (jamais de faux vert).
set -euo pipefail

REPORT=docs/artifacts/gitleaks-worktree.json
mkdir -p docs/artifacts
ARGS=(detect --no-git --redact --config=.gitleaks.toml --report-format=json)

if docker info >/dev/null 2>&1; then
  docker run --rm -v "$PWD:/repo" -w /repo zricethezav/gitleaks:latest "${ARGS[@]}" --source=/repo --report-path="/repo/$REPORT"
elif command -v gitleaks >/dev/null 2>&1; then
  gitleaks "${ARGS[@]}" --source=. --report-path="$REPORT"
else
  echo "[secrets:scan] ni Docker ni gitleaks disponible : scan impossible." >&2
  exit 1
fi
