#!/usr/bin/env bash
# ==============================================================================
# Mi baño — Auto-despliegue a GitHub Pages para Debian 13 XFCE
# Repositorio: https://github.com/CoipoNorte/miba-o
# Sitio web:   https://coiponorte.github.io/miba-o/
# ==============================================================================
set -euo pipefail

REPO="${REPO:-https://github.com/CoipoNorte/miba-o.git}"
REPO_SLUG="CoipoNorte/miba-o"
PAGES_URL="https://coiponorte.github.io/miba-o/"
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

# Si se abre con doble clic en XFCE sin terminal interactiva, abrir xfce4-terminal
if [ ! -t 0 ] && [ -n "${DISPLAY:-}" ] && [ "${MIBANO_IN_TERM:-0}" != "1" ]; then
  if command -v xfce4-terminal >/dev/null 2>&1; then
    exec xfce4-terminal --title="Mi baño · Publicar en GitHub Pages" \
      --command="env MIBANO_IN_TERM=1 MIBANO_PAUSE=1 bash '${BASH_SOURCE[0]}'"
  elif command -v x-terminal-emulator >/dev/null 2>&1; then
    exec x-terminal-emulator -e env MIBANO_IN_TERM=1 MIBANO_PAUSE=1 bash "${BASH_SOURCE[0]}"
  fi
fi

C_RESET="\033[0m"
C_GREEN="\033[1;32m"
C_CYAN="\033[1;36m"
C_YELLOW="\033[1;33m"
C_RED="\033[1;31m"

info() { echo -e "${C_CYAN}▸${C_RESET} $1"; }
ok()   { echo -e "${C_GREEN}✓${C_RESET} $1"; }
warn() { echo -e "${C_YELLOW}!${C_RESET} $1"; }
err()  { echo -e "${C_RED}✗${C_RESET} $1" >&2; }

finish_exit() {
  local code="${1:-0}"
  if [ "${MIBANO_PAUSE:-0}" = "1" ] && [ -t 0 ]; then
    echo ""
    read -r -p "Presiona [Enter] para cerrar esta ventana..." _
  fi
  exit "$code"
}

setup_gh_browser_login() {
  if ! command -v gh >/dev/null 2>&1; then
    info "Instalando GitHub CLI (gh) con apt en Debian..."
    sudo apt update && sudo apt install -y gh
  fi
  echo ""
  info "Iniciando sesión en GitHub con tu navegador..."
  echo "  (Cuando aparezca un código de 8 letras, cópialo, presiona Enter y autorízalo en el navegador)"
  gh auth login -h github.com -p https -w
  gh auth setup-git
  ok "Sesión de GitHub vinculada correctamente con Git."
}

push_with_auth_retry() {
  local branch_spec="$1"
  local extra_flag="${2:-}"

  if [ -n "$extra_flag" ]; then
    if git push "$extra_flag" origin "$branch_spec"; then
      return 0
    fi
  else
    if git push -u origin "$branch_spec"; then
      return 0
    fi
  fi

  echo ""
  warn "GitHub rechazó el envío por falta de sesión o permisos."
  echo "  Recuerda: 'git config user.name' solo firma tus cambios, no inicia sesión en GitHub."
  echo "  Además, GitHub ya no acepta tu contraseña normal en la terminal."
  echo ""
  read -r -p "¿Quieres iniciar sesión automáticamente con el navegador usando GitHub CLI (gh)? [S/n]: " RESP
  if [[ ! "${RESP:-S}" =~ ^[nN]$ ]]; then
    setup_gh_browser_login
    if [ -n "$extra_flag" ]; then
      git push "$extra_flag" origin "$branch_spec"
    else
      git push -u origin "$branch_spec"
    fi
  else
    err "No se pudo subir a GitHub. Ejecuta nuevamente ./desplegar.sh usando un Personal Access Token (PAT) como contraseña o instala 'gh'."
    finish_exit 1
  fi
}

echo "══════════════════════════════════════════════════════════════"
echo "  Mi baño · Auto-despliegue a GitHub Pages (Debian 13 XFCE)"
echo "══════════════════════════════════════════════════════════════"

# 1. Verificar programas básicos
MISSING=()
for program in git node npm tar; do
  if ! command -v "$program" >/dev/null 2>&1; then
    MISSING+=("$program")
  fi
done

if [ "${#MISSING[@]}" -gt 0 ]; then
  warn "Faltan herramientas necesarias: ${MISSING[*]}"
  read -r -p "¿Deseas instalarlas ahora con sudo apt install? [S/n]: " INSTALL_DEPS
  if [[ ! "${INSTALL_DEPS:-S}" =~ ^[nN]$ ]]; then
    sudo apt update && sudo apt install -y git nodejs npm tar
  else
    err "Instala ${MISSING[*]} antes de continuar."
    finish_exit 1
  fi
fi

ok "Herramientas listas: git $(git --version | awk '{print $3}'), node $(node -v), npm $(npm -v)"

# 2. Verificar identidad de autor en Git (user.name y user.email)
GIT_NAME="$(git config user.name || true)"
GIT_EMAIL="$(git config user.email || true)"

if [ -z "$GIT_NAME" ]; then
  read -r -p "Tu nombre para firmar commits en Git [CoipoNorte]: " INPUT_NAME
  GIT_NAME="${INPUT_NAME:-CoipoNorte}"
  git config --global user.name "$GIT_NAME"
fi

if [ -z "$GIT_EMAIL" ]; then
  read -r -p "Tu correo para firmar commits en Git: " INPUT_EMAIL
  GIT_EMAIL="${INPUT_EMAIL:-coiponorte@users.noreply.github.com}"
  git config --global user.email "$GIT_EMAIL"
fi

ok "Autor Git configurado: ${GIT_NAME} <${GIT_EMAIL}>"

# 3. Instalar dependencias y compilar el proyecto
info "Comprobando y compilando el proyecto en: $ROOT"
cd "$ROOT"

if [ -f "package-lock.json" ]; then
  info "Instalando dependencias con npm ci..."
  npm ci --no-audit --no-fund || npm install --no-audit --no-fund
else
  info "No se encontró package-lock.json; instalando dependencias y generándolo con npm install..."
  npm install --no-audit --no-fund
fi

info "Ejecutando compilación de producción (npm run build)..."
npm run build

if [ ! -f "dist/index.html" ]; then
  err "Error: no se generó dist/index.html tras compilar."
  finish_exit 1
fi

touch dist/.nojekyll
cp dist/index.html dist/404.html
ok "Aplicación compilada sin errores."

# 4. Verificar sesión en GitHub antes de subir (si usa HTTPS)
if [[ "$REPO" == https://* ]]; then
  if command -v gh >/dev/null 2>&1; then
    if gh auth status >/dev/null 2>&1; then
      gh auth setup-git >/dev/null 2>&1 || true
      ok "Sesión de GitHub activa mediante GitHub CLI (gh)."
    else
      echo ""
      warn "Tienes 'gh' instalado, pero aún no has iniciado sesión en GitHub."
      read -r -p "¿Iniciar sesión ahora con el navegador? [S/n]: " LOGIN_NOW
      if [[ ! "${LOGIN_NOW:-S}" =~ ^[nN]$ ]]; then
        setup_gh_browser_login
      fi
    fi
  elif [ -z "$(git config credential.helper || true)" ]; then
    echo ""
    info "Cómo conectarte a tu cuenta de GitHub para subir el sitio:"
    echo "  (Nota: 'git config user.name' solo firma tus archivos, falta iniciar sesión en GitHub)"
    echo "  [1] Iniciar sesión fácil desde el navegador (instala 'gh' con apt) [Recomendado]"
    echo "  [2] Ya tengo un Token (PAT) para pegarlo cuando Git pida Password"
    read -r -p "Elige una opción [1/2, Enter = 1]: " AUTH_CHOICE
    if [ "${AUTH_CHOICE:-1}" = "1" ]; then
      setup_gh_browser_login
    else
      info "Cuando Git pida 'Username' escribe CoipoNorte y en 'Password' pega tu Token (PAT)."
    fi
  fi
fi

# 5. Clonar en carpeta temporal, limpiar archivos sobrantes y actualizar rama 'main'
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT

info "Conectando con $REPO ..."
if git clone "$REPO" "$TEMP/repo" 2>/dev/null; then
  cd "$TEMP/repo"
  if git show-ref --verify --quiet refs/heads/main; then
    git checkout main
  elif git show-ref --verify --quiet refs/remotes/origin/main; then
    git checkout -B main origin/main
  else
    git checkout -B main
  fi
else
  mkdir -p "$TEMP/repo"
  cd "$TEMP/repo"
  git init -q -b main
  git remote add origin "$REPO"
fi

git config user.name "$GIT_NAME"
git config user.email "$GIT_EMAIL"

# Limpiar árbol previo (elimina node_modules/ o dist/ subidos por error antes) conservando .git
find "$TEMP/repo" -mindepth 1 -maxdepth 1 ! -name '.git' -exec rm -rf {} +

# Copiar código limpio incluyendo archivos ocultos (.gitignore y .github/workflows/pages.yml)
tar -C "$ROOT" \
  --exclude='./.git' \
  --exclude='./node_modules' \
  --exclude='./dist' \
  --exclude='./.vite' \
  --exclude='./.env' \
  --exclude='./.env.*' \
  --exclude='*.ics' \
  -cf - . | tar -C "$TEMP/repo" -xf -

git add -A
if git diff --cached --quiet; then
  ok "La rama 'main' ya tenía los últimos archivos fuente."
else
  git commit -m "Actualizar rutina capilar Mi baño ($(date '+%Y-%m-%d %H:%M'))"
  info "Subiendo código fuente y workflow a 'main'..."
  push_with_auth_retry "main"
  ok "Rama 'main' actualizada en GitHub."
fi

# 6. Publicar también la compilación lista en la rama 'gh-pages'
info "Publicando sitio compilado en la rama 'gh-pages'..."
mkdir -p "$TEMP/pages"
cp -r "$ROOT/dist/." "$TEMP/pages/"
cd "$TEMP/pages"
git init -q -b gh-pages
git config user.name "$GIT_NAME"
git config user.email "$GIT_EMAIL"
git add -A
git commit -q -m "Desplegar Mi baño en GitHub Pages ($(date '+%Y-%m-%d %H:%M'))"
git remote add origin "$REPO"
push_with_auth_retry "gh-pages:gh-pages" "--force"
ok "Rama 'gh-pages' publicada."

# 7. Si 'gh' está activo, activar GitHub Pages automáticamente si aún no estaba encendido
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  if ! gh api "repos/${REPO_SLUG}/pages" >/dev/null 2>&1; then
    info "Activando GitHub Pages automáticamente en ${REPO_SLUG}..."
    gh api -X POST "repos/${REPO_SLUG}/pages" -f build_type=workflow >/dev/null 2>&1 \
      || gh api -X POST "repos/${REPO_SLUG}/pages" -f "source[branch]=gh-pages" -f "source[path]=/" >/dev/null 2>&1 \
      || true
  fi
fi

if command -v notify-send >/dev/null 2>&1 && [ -n "${DISPLAY:-}" ]; then
  notify-send -a "Mi baño" "Despliegue enviado a GitHub" "Disponible en unos momentos en ${PAGES_URL}" || true
fi

echo ""
echo -e "${C_GREEN}══════════════════════════════════════════════════════════════${C_RESET}"
echo -e "${C_GREEN}  ¡Todo listo! Despliegue enviado correctamente.${C_RESET}"
echo -e "  Sitio web:    ${C_CYAN}${PAGES_URL}${C_RESET}"
echo -e "  Repositorio:  https://github.com/${REPO_SLUG}"
echo ""
echo "  Nota: Espera 1 a 2 minutos a que GitHub publique la página."
echo "  Si es la primera vez y tras 2 minutos ves 404, verifica en:"
echo "  https://github.com/${REPO_SLUG}/settings/pages"
echo "  que 'Source' esté en 'GitHub Actions' (o rama 'gh-pages')."
echo -e "${C_GREEN}══════════════════════════════════════════════════════════════${C_RESET}"

finish_exit 0
