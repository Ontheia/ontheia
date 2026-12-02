#!/bin/bash
set -e

trap 'stty echo 2>/dev/null' EXIT INT TERM

# The entire script body lives in a function: bash parses it completely before
# executing, so the `git pull` inside — which replaces this very file — cannot
# make the running interpreter continue reading a newer version mid-execution.
ontheia_update_main() {

# ─── Phases ──────────────────────────────────────────────────────────────────
# Updates follow published releases: the checkout stands on a release tag
# ("HEAD detached at vX.Y.Z" is the normal state) and the prebuilt images of
# that version are pulled. Never `git pull` by hand.
#
# Phase 1 (checks, backup, switch to the release tag) runs in the script that
# is installed. Phase 2 (env migration, images, migrations, start) runs in the
# script of the release just checked out: phase 1 hands over with
#   bash scripts/update.sh --after-pull <old version> <language>
# so a release can change how it is installed and the change already applies
# to the update that brings it.
AFTER_PULL=false
if [ "$1" = "--after-pull" ]; then
    AFTER_PULL=true
    CURRENT_VERSION="$2"
    LANG_CHOICE="${3:-1}"
fi

# ─── Colors ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[1;34m'
BOLD='\033[1m'
NC='\033[0m'

if [ "$AFTER_PULL" = false ]; then

# ─── Banner ───────────────────────────────────────────────────────────────────
[ -n "$TERM" ] && clear || echo ""
echo -e "${BLUE}"
echo "  ___  _   _ _____ _   _ _____ ___  _     "
echo " / _ \| \ | |_   _| | | | ____|_ _|/ \    "
echo "| | | |  \| | | | | |_| |  _|  | |/ _ \   "
echo "| |_| | |\  | | | |  _  | |___ | / ___ \  "
echo " \___/|_| \_| |_| |_| |_|_____|_/_/   \_\ "
echo -e "${NC}"
echo "===================================================="
echo "       Self-hosted AI Agent Platform"
echo "===================================================="
echo ""

# ─── Language ─────────────────────────────────────────────────────────────────
echo "Select Language / Sprache wählen:"
echo "1) English"
echo "2) Deutsch"
echo -n "Selection / Auswahl [1]: "
read LANG_CHOICE
LANG_CHOICE=${LANG_CHOICE:-1}

fi

if [ "$LANG_CHOICE" = "2" ]; then
    MSG_CHECK="Prüfe Voraussetzungen..."
    MSG_ERR_GIT="Fehler: 'git' ist nicht installiert."
    MSG_ERR_DOCKER="Fehler: 'docker' ist nicht installiert."
    MSG_ERR_COMPOSE="Fehler: 'docker compose' ist nicht verfügbar."
    MSG_ERR_NOVERSION="Fehler: VERSION-Datei nicht gefunden. Bitte stelle sicher, dass du im Ontheia-Verzeichnis bist."
    MSG_CURRENT_VERSION="Aktuelle Version:"
    MSG_FETCHING="Prüfe auf neue Version..."
    MSG_ERR_NOREPO="Fehler: Kein Git-Repository gefunden. Wurde Ontheia via git clone installiert?"
    MSG_NEW_VERSION="Neue Version verfügbar:"
    MSG_UP_TO_DATE="Du verwendest bereits die aktuelle Version."
    MSG_CONTINUE_ANYWAY="Trotzdem fortfahren? (Neustart der Dienste) [j/N]: "
    MSG_CONFIRM="Update starten? Alle Dienste werden kurz gestoppt. [j/N]: "
    MSG_ABORT="Update abgebrochen."
    MSG_BACKUP="Erstelle Datenbank-Backup..."
    MSG_BACKUP_OK="✓ Backup erstellt:"
    MSG_BACKUP_SKIP="Backup übersprungen (kein laufender DB-Container gefunden)."
    MSG_PULLING="Lade neue Version herunter..."
    MSG_STOPPING="Stoppe Dienste..."
    MSG_BUILDING="Baue Container neu..."
    MSG_MIGRATING="Führe Datenbank-Migrationen aus..."
    MSG_STARTING="Starte alle Dienste..."
    MSG_WAIT="Warte auf Dienste..."
    MSG_SUCCESS_HOST="✓ Host API ist online"
    MSG_SUCCESS_WEB="✓ WebUI ist online"
    MSG_WARN_TIMEOUT="! Hinweis: Dienste benötigen etwas länger. Bitte manuell prüfen."
    MSG_DONE="Update erfolgreich abgeschlossen!"
    MSG_BACKUP_HINT="Tipp: Backup vor dem Update unter:"
    MSG_ENV_ADDED="✓ Neue Umgebungsvariable in .env ergänzt:"
    MSG_SKILLS="Registriere mitgelieferte Skills..."
    MSG_ERR_RELEASE="Fehler: Das neueste Release konnte nicht ermittelt werden (GitHub nicht erreichbar?)."
    MSG_LOCAL_CHANGES="Update abgebrochen: Diese Dateien im Checkout wurden lokal geändert:"
    MSG_LOCAL_CHANGES_HINT="Änderungen sichern (git stash) oder zurücksetzen (git checkout -- <datei>), dann das Update erneut starten. Eigene Einstellungen gehören in .env oder docker-compose.override.yml."
    MSG_PORTS_MOVED="✓ Ports aus docker-compose.yml in .env übernommen:"
    MSG_SWITCHING="Wechsle auf Release"
    MSG_PULLING_IMAGES="Lade Container-Images..."
    MSG_ERR_PULL="Fehler: Die Images konnten nicht geladen werden. Die Dienste laufen unverändert weiter."
    MSG_ERR_PULL_HINT="Erneut versuchen, oder lokal bauen: COMPOSE_FILE=docker-compose.yml:docker-compose.build.yml in .env eintragen."
else
    MSG_CHECK="Checking prerequisites..."
    MSG_ERR_GIT="Error: 'git' is not installed."
    MSG_ERR_DOCKER="Error: 'docker' is not installed."
    MSG_ERR_COMPOSE="Error: 'docker compose' is not available."
    MSG_ERR_NOVERSION="Error: VERSION file not found. Make sure you are in the Ontheia directory."
    MSG_CURRENT_VERSION="Current version:"
    MSG_FETCHING="Checking for new version..."
    MSG_ERR_NOREPO="Error: No git repository found. Was Ontheia installed via git clone?"
    MSG_NEW_VERSION="New version available:"
    MSG_UP_TO_DATE="You are already on the latest version."
    MSG_CONTINUE_ANYWAY="Continue anyway? (Restart services) [y/N]: "
    MSG_CONFIRM="Start update? All services will be stopped briefly. [y/N]: "
    MSG_ABORT="Update aborted."
    MSG_BACKUP="Creating database backup..."
    MSG_BACKUP_OK="✓ Backup created:"
    MSG_BACKUP_SKIP="Backup skipped (no running DB container found)."
    MSG_PULLING="Downloading new version..."
    MSG_STOPPING="Stopping services..."
    MSG_BUILDING="Rebuilding containers..."
    MSG_MIGRATING="Running database migrations..."
    MSG_STARTING="Starting all services..."
    MSG_WAIT="Waiting for services..."
    MSG_SUCCESS_HOST="✓ Host API is online"
    MSG_SUCCESS_WEB="✓ WebUI is online"
    MSG_WARN_TIMEOUT="! Note: Services are taking longer than expected. Please check manually."
    MSG_DONE="Update completed successfully!"
    MSG_BACKUP_HINT="Tip: Backup stored at:"
    MSG_ENV_ADDED="✓ New environment variable added to .env:"
    MSG_SKILLS="Registering bundled skills..."
    MSG_ERR_RELEASE="Error: Could not determine the latest release (GitHub unreachable?)."
    MSG_LOCAL_CHANGES="Update aborted: these files in the checkout were changed locally:"
    MSG_LOCAL_CHANGES_HINT="Save (git stash) or discard (git checkout -- <file>) the changes, then start the update again. Own settings belong in .env or docker-compose.override.yml."
    MSG_PORTS_MOVED="✓ Ports moved from docker-compose.yml to .env:"
    MSG_SWITCHING="Switching to release"
    MSG_PULLING_IMAGES="Pulling container images..."
    MSG_ERR_PULL="Error: The images could not be pulled. The services keep running unchanged."
    MSG_ERR_PULL_HINT="Try again, or build locally: add COMPOSE_FILE=docker-compose.yml:docker-compose.build.yml to .env."
fi

# ─── Helpers ─────────────────────────────────────────────────────────────────
# Latest published release (e.g. v0.11.0). A release is created only after its
# images are built; the highest tag could name a version whose images are
# still being built. Falls back to the highest stable tag without the API.
resolve_release_tag() {
    local tag
    # ONTHEIA_RELEASE_TAG pins a release (e.g. v0.11.0) instead of the latest.
    if [ -n "$ONTHEIA_RELEASE_TAG" ]; then echo "$ONTHEIA_RELEASE_TAG"; return; fi
    tag=$(curl -fsSL --connect-timeout 10 "https://api.github.com/repos/Ontheia/ontheia/releases/latest" 2>/dev/null \
        | grep -m1 '"tag_name"' | sed -E 's/.*"tag_name"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/')
    if [ -z "$tag" ]; then
        tag=$(git ls-remote --tags --refs origin 'v*' 2>/dev/null \
            | sed 's#.*refs/tags/##' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1)
    fi
    echo "$tag"
}

set_env() {
    if grep -q "^$1=" .env 2>/dev/null; then
        sed -i "s|^$1=.*|$1=$2|" .env
    else
        echo "$1=$2" >> .env
    fi
}

# Installers before 0.11 wrote custom ports into docker-compose.yml. Take the
# ports actually published by the running containers into .env (where
# docker-compose.yml reads them since 0.11), then restore docker-compose.yml
# if the ports were its only local change. Runs before the services stop.
move_ports_to_env() {
    [ -f .env ] || return 0
    local var service port published moved=""
    for entry in ONTHEIA_API_PORT:host:8080 ONTHEIA_WEB_PORT:webui:5173; do
        var=${entry%%:*}; service=${entry#*:}; service=${service%%:*}; port=${entry##*:}
        grep -q "^${var}=" .env && continue
        published=$(docker compose port "$service" "$port" 2>/dev/null | head -1)
        published=${published##*:}
        if [ -n "$published" ] && [ "$published" != "$port" ]; then
            set_env "$var" "$published"
            moved="$moved $var=$published"
        fi
    done
    [ -n "$moved" ] && echo "$MSG_PORTS_MOVED$moved"
    if ! git diff --quiet -- docker-compose.yml 2>/dev/null; then
        if [ -z "$(git diff -U0 -- docker-compose.yml | grep -E '^[-+] ' | grep -vE '^[-+][[:space:]]+- "([0-9]+|\$\{ONTHEIA_(API|WEB)_PORT:-[0-9]+\}):(8080|5173)"$')" ]; then
            git checkout --quiet -- docker-compose.yml
        fi
    fi
}

# Stop before anything changes if tracked files were edited locally: switching
# the checkout would carry or refuse them, and the next release could not
# apply cleanly. .env, data and docker-compose.override.yml are not tracked.
require_clean_checkout() {
    local changed
    changed=$(git status --porcelain --untracked-files=no)
    if [ -n "$changed" ]; then
        echo -e "${RED}$MSG_LOCAL_CHANGES${NC}"
        echo "$changed" | sed 's/^/    /'
        echo -e "${YELLOW}$MSG_LOCAL_CHANGES_HINT${NC}"
        exit 1
    fi
}

# Image tag for this checkout: the release tag it stands on (v0.11.0-rc.1 →
# 0.11.0-rc.1), otherwise the VERSION file (tarball installs, --build).
image_version() {
    local tag
    if tag=$(git describe --tags --exact-match HEAD 2>/dev/null); then
        echo "${tag#v}"
    else
        tr -d '[:space:]' < VERSION
    fi
}

# Releases from 0.11 on update by checking out tags (detached HEAD). Older
# ones update with `git pull`, which needs a branch: for them (the window
# before the first such release, or a pinned downgrade) the local main is set
# to the tag instead.
release_follows_tags() {
    git show "$1:scripts/update.sh" 2>/dev/null | grep -q 'switch_to_release'
}

switch_to_release() {
    echo "$MSG_SWITCHING $1..."
    git fetch --quiet --tags origin
    if release_follows_tags "$1"; then
        git -c advice.detachedHead=false checkout --quiet "$1"
    else
        git checkout --quiet -B main "$1"
    fi
}

if [ "$AFTER_PULL" = false ]; then

# ─── Prerequisites ────────────────────────────────────────────────────────────
echo "$MSG_CHECK"

if ! command -v git &>/dev/null; then
    echo -e "${RED}$MSG_ERR_GIT${NC}"; exit 1
fi
if ! command -v docker &>/dev/null; then
    echo -e "${RED}$MSG_ERR_DOCKER${NC}"; exit 1
fi
if ! docker compose version &>/dev/null; then
    echo -e "${RED}$MSG_ERR_COMPOSE${NC}"; exit 1
fi
if [ ! -f "VERSION" ]; then
    echo -e "${RED}$MSG_ERR_NOVERSION${NC}"; exit 1
fi
if [ ! -d ".git" ]; then
    echo -e "${RED}$MSG_ERR_NOREPO${NC}"; exit 1
fi

# ─── Version check ───────────────────────────────────────────────────────────
CURRENT_VERSION=$(cat VERSION | tr -d '[:space:]')
echo ""
echo -e "${BOLD}$MSG_CURRENT_VERSION ${BLUE}v${CURRENT_VERSION}${NC}"
echo ""

echo "$MSG_FETCHING"
TARGET_TAG=$(resolve_release_tag)
if [ -z "$TARGET_TAG" ]; then
    echo -e "${RED}$MSG_ERR_RELEASE${NC}"; exit 1
fi
REMOTE_VERSION=${TARGET_TAG#v}
SKIP_CONFIRM=false

if [ -z "$REMOTE_VERSION" ] || [ "$REMOTE_VERSION" = "$CURRENT_VERSION" ]; then
    echo -e "${GREEN}$MSG_UP_TO_DATE${NC}"
    echo -n "$MSG_CONTINUE_ANYWAY"
    read FORCE
    FORCE=$(echo "$FORCE" | tr '[:upper:]' '[:lower:]')
    if [ "$FORCE" != "y" ] && [ "$FORCE" != "j" ]; then
        echo "$MSG_ABORT"; exit 0
    fi
    SKIP_CONFIRM=true
else
    echo -e "${GREEN}$MSG_NEW_VERSION ${BOLD}v${REMOTE_VERSION}${NC}"
    echo ""
fi

# ─── Confirm ─────────────────────────────────────────────────────────────────
if [ "$SKIP_CONFIRM" = false ]; then
    echo -n "$MSG_CONFIRM"
    read CONFIRM
    CONFIRM=$(echo "$CONFIRM" | tr '[:upper:]' '[:lower:]')
    if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "j" ]; then
        echo "$MSG_ABORT"; exit 0
    fi
fi

echo ""
echo "----------------------------------------------------"

move_ports_to_env
require_clean_checkout

# ─── Backup ──────────────────────────────────────────────────────────────────
echo "$MSG_BACKUP"
BACKUP_DIR="./backups"
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

if docker ps --format '{{.Names}}' | grep -q "ontheia-db"; then
    BACKUP_FILE="$BACKUP_DIR/ontheia-db-${TIMESTAMP}.sql"
    docker exec ontheia-db pg_dump -U postgres ontheia > "$BACKUP_FILE" 2>/dev/null
    echo -e "${GREEN}$MSG_BACKUP_OK ${BOLD}$BACKUP_FILE${NC}"

    # Migration: namespaces/ -> sources/ (einmalig, v0.1.10+)
    # Prüft ob namespaces/ noch echten Inhalt hat (nicht nur .gitkeep-Dateien)
    if [ -d "$(pwd)/namespaces" ]; then
        REAL_FILES=$(find "$(pwd)/namespaces" -type f ! -name '.gitkeep' | wc -l)
        if [ "$REAL_FILES" -gt 0 ]; then
            echo -e "${YELLOW}Migration: Renaming namespaces/ -> sources/ (${REAL_FILES} files) ...${NC}"
            rm -rf "$(pwd)/sources"
            mv "$(pwd)/namespaces" "$(pwd)/sources"
            echo -e "${GREEN}Migration complete: sources/ ready${NC}"
        fi
    fi

    # Leeres namespaces/-Verzeichnis entfernen (Artefakt von Docker-Bind-Mount)
    if [ -d "$(pwd)/namespaces" ]; then
        REMAINING=$(find "$(pwd)/namespaces" -mindepth 1 | wc -l)
        if [ "$REMAINING" -eq 0 ]; then
            rmdir "$(pwd)/namespaces"
        fi
    fi

    # Sources-Verzeichnis sichern falls vorhanden
    if [ -d "$(pwd)/sources" ]; then
        NS_BACKUP="$BACKUP_DIR/sources-${TIMESTAMP}.tar.gz"
        tar czf "$NS_BACKUP" -C "$(pwd)" sources 2>/dev/null || true
        [ -f "$NS_BACKUP" ] && echo -e "${GREEN}$MSG_BACKUP_OK ${BOLD}$NS_BACKUP${NC}"
    fi
else
    echo -e "${YELLOW}$MSG_BACKUP_SKIP${NC}"
fi

echo ""

# ─── Switch to the release ───────────────────────────────────────────────────
echo "$MSG_PULLING"
switch_to_release "$TARGET_TAG"
export ONTHEIA_UPDATE_ON_RELEASE=1

# Hand phase 2 to the release just checked out (see "Phases" above). The
# marker check keeps this working if its script predates the handover.
if grep -q 'ONTHEIA_UPDATE_AFTER_PULL' scripts/update.sh; then
    exec bash scripts/update.sh --after-pull "$CURRENT_VERSION" "$LANG_CHOICE"
fi

fi
# ONTHEIA_UPDATE_AFTER_PULL — phase 2 starts here.

# Coming from a phase 1 before 0.11, which ran `git pull` on main: switch to
# the latest release now and continue in its script.
if [ -z "$ONTHEIA_UPDATE_ON_RELEASE" ]; then
    export ONTHEIA_UPDATE_ON_RELEASE=1
    TARGET_TAG=$(resolve_release_tag)
    git fetch --quiet --tags origin 2>/dev/null || true
    # Also when HEAD is already the tagged commit but still on a branch (the
    # pull landed exactly on it): the checkout stands on the tag itself.
    if [ -n "$TARGET_TAG" ] && { [ "$(git describe --tags --exact-match HEAD 2>/dev/null)" != "$TARGET_TAG" ] \
        || { git symbolic-ref -q HEAD >/dev/null && release_follows_tags "$TARGET_TAG"; }; }; then
        move_ports_to_env
        require_clean_checkout
        switch_to_release "$TARGET_TAG"
        if grep -q 'ONTHEIA_UPDATE_AFTER_PULL' scripts/update.sh; then
            exec bash scripts/update.sh --after-pull "$CURRENT_VERSION" "$LANG_CHOICE"
        fi
    fi
fi

NEW_VERSION=$(cat VERSION | tr -d '[:space:]')

# ─── Env migration ────────────────────────────────────────────────────────────
# Append variables introduced by newer versions to an existing .env (additive
# only — existing values are never touched). Keep in sync with .env.example.
if [ -f .env ] && ! grep -q '^FILES_SKILL_ROOTS=' .env; then
    {
        echo ""
        echo "# Directories the bundled files skill may access (colon-separated)."
        echo "# {user} = per-user isolation; see the files skill's Admin Guide (SKILL.md)."
        echo "# /data/files is mounted from ./data/files (docker-compose.yml)."
        echo "FILES_SKILL_ROOTS=/data/files/{user}"
    } >> .env
    echo "$MSG_ENV_ADDED FILES_SKILL_ROOTS"
fi

move_ports_to_env
if [ -f .env ]; then
    set_env ONTHEIA_VERSION "$(image_version)"
fi

# ─── Images ──────────────────────────────────────────────────────────────────
# Before stopping, so the services are down only for the restart. Builds when
# docker-compose.build.yml is active (COMPOSE_FILE in .env), pulls otherwise.
if docker compose config 2>/dev/null | grep -qE '^    build:'; then
    echo "$MSG_BUILDING"
    docker compose build --quiet host webui
else
    echo "$MSG_PULLING_IMAGES"
    if ! docker compose pull --quiet host webui; then
        echo -e "${RED}$MSG_ERR_PULL${NC}"
        echo -e "${YELLOW}$MSG_ERR_PULL_HINT${NC}"
        exit 1
    fi
fi

# ─── Stop ────────────────────────────────────────────────────────────────────
echo "$MSG_STOPPING"
docker compose down --timeout 30

# ─── Migrate ─────────────────────────────────────────────────────────────────
echo "$MSG_MIGRATING"
docker compose up -d db migrator
docker compose wait migrator

# ─── Start ───────────────────────────────────────────────────────────────────
echo "$MSG_STARTING"
docker compose up -d

# ─── Bundled skills ──────────────────────────────────────────────────────────
# Register skills newly bundled with this version and assign them to their
# default agent (idempotent; does not touch agents, providers, or settings).
echo "$MSG_SKILLS"
docker compose exec -T host node dist/scripts/bootstrap.js --skills-only || true

# ─── Health check ────────────────────────────────────────────────────────────
echo ""
echo "$MSG_WAIT"

LOCAL_IP=$(hostname -I | awk '{print $1}')
API_PORT=$(grep -E '^ONTHEIA_API_PORT=' .env 2>/dev/null | tail -1 | cut -d= -f2)
WEB_PORT=$(grep -E '^ONTHEIA_WEB_PORT=' .env 2>/dev/null | tail -1 | cut -d= -f2)
API_PORT=${API_PORT:-8080}
WEB_PORT=${WEB_PORT:-5173}
API_URL="http://${LOCAL_IP}:${API_PORT}/health"
WEB_URL="http://${LOCAL_IP}:${WEB_PORT}"

MAX_RETRIES=30
COUNT=0
API_OK=false
WEB_OK=false

until [ $COUNT -ge $MAX_RETRIES ]; do
    if [ "$API_OK" = false ]; then
        if curl -s "$API_URL" 2>/dev/null | grep -q '"status":"ok"'; then
            API_OK=true
            echo -e "${GREEN}$MSG_SUCCESS_HOST${NC}"
        fi
    fi
    if [ "$WEB_OK" = false ]; then
        if curl -s --head --fail "$WEB_URL" &>/dev/null; then
            WEB_OK=true
            echo -e "${GREEN}$MSG_SUCCESS_WEB${NC}"
        fi
    fi
    [ "$API_OK" = true ] && [ "$WEB_OK" = true ] && break
    sleep 3
    COUNT=$((COUNT + 1))
done

if [ "$API_OK" = false ] || [ "$WEB_OK" = false ]; then
    echo -e "${YELLOW}$MSG_WARN_TIMEOUT${NC}"
fi

# ─── Done ────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}====================================================${NC}"
echo -e "${GREEN}${BOLD}   $MSG_DONE${NC}"
echo -e "${GREEN}${BOLD}====================================================${NC}"
echo -e "  ${BOLD}v${CURRENT_VERSION}${NC} → ${GREEN}${BOLD}v${NEW_VERSION}${NC}"
echo ""
echo -e "  WebUI:  ${BLUE}http://${LOCAL_IP}:${WEB_PORT}${NC}"
echo -e "  API:    http://${LOCAL_IP}:${API_PORT}"
echo ""
echo -e "  ${YELLOW}$MSG_BACKUP_HINT${NC}"
echo -e "  ${BOLD}$(pwd)/backups/${NC}"
echo -e "${GREEN}${BOLD}====================================================${NC}"

# ─── Breaking changes ─────────────────────────────────────────────────────────
# Since 0.10.2, phase 2 runs in the script of the target release, so a step
# added here for release N does run when updating to N. Phase 1 still runs in
# the installed version: changes before the handover take effect one update
# later. Updates from 0.10.1 or older run their own phase 2 without handover.
}

ontheia_update_main "$@"
exit $?
