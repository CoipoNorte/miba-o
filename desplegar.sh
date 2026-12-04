#!/usr/bin/env bash
set -euo pipefail

REPO="https://github.com/CoipoNorte/miba-o.git"
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

for program in git node npm tar; do
  if ! command -v "$program" >/dev/null 2>&1; then
    echo "Falta $program. Instálalo antes de continuar." >&2
    exit 1
  fi
done

echo "Comprobando el proyecto..."
cd "$ROOT"
npm ci
npm run build

# Work in a fresh clone so existing GitHub history is preserved.
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT
echo "Conectando con $REPO ..."
git clone "$REPO" "$TEMP/repo"
cd "$TEMP/repo"
if git show-ref --verify --quiet refs/heads/main; then
  git switch main
else
  git switch -c main
fi

tar -C "$ROOT" --exclude='./.git' --exclude='./node_modules' --exclude='./dist' --exclude='./.env' --exclude='./.env.*' -cf - . | tar -xf -
git add -A
if git diff --cached --quiet; then
  echo "No hay cambios nuevos para publicar."
  exit 0
fi

if ! git var GIT_AUTHOR_IDENT >/dev/null 2>&1; then
  echo "Configura git: git config --global user.name 'Tu nombre' y git config --global user.email 'tu@email.com'" >&2
  exit 1
fi

git commit -m "Actualizar rutina capilar"
git push -u origin main
echo "Código enviado. GitHub Actions publicará https://coiponorte.github.io/miba-o/ en unos minutos."