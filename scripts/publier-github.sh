#!/usr/bin/env bash
# ============================================================================
#  BatiChif — publier le dépôt sur GitHub
#
#  Ce script ne contient AUCUN identifiant. Il utilise, dans cet ordre :
#    1. la variable d'environnement GITHUB_TOKEN (jeton personnel, jamais écrit
#       sur le disque) ;
#    2. sinon les identifiants déjà configurés sur la machine
#       (gh auth login, ou cache d'identifiants git / SSH).
#
#  Utilisation :
#      ./scripts/publier-github.sh                 # diagnostic seulement
#      ./scripts/publier-github.sh --publier       # pousse la branche courante
#      ./scripts/publier-github.sh --publier --force   # remplace main à distance
#      ./scripts/publier-github.sh --publier --branche v1.4
#
#  Le dépôt distant visé : https://github.com/EngManu/BatiChif.git
# ============================================================================
set -euo pipefail

DEPOT="${BATICHIF_DEPOT:-https://github.com/EngManu/BatiChif.git}"
BRANCHE=""
PUBLIER=0
FORCE=0

while [ $# -gt 0 ]; do
  case "$1" in
    --publier) PUBLIER=1 ;;
    --force)   FORCE=1 ;;
    --branche) shift; BRANCHE="${1:-}" ;;
    --depot)   shift; DEPOT="${1:-}" ;;
    -h|--help)
      sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'
      exit 0 ;;
    *) echo "Option inconnue : $1" >&2; exit 2 ;;
  esac
  shift
done

cd "$(dirname "$0")/.."

bleu()  { printf '\033[1;36m%s\033[0m\n' "$*"; }
vert()  { printf '\033[1;32m%s\033[0m\n' "$*"; }
jaune() { printf '\033[1;33m%s\033[0m\n' "$*"; }
rouge() { printf '\033[1;31m%s\033[0m\n' "$*"; }

BRANCHE="${BRANCHE:-$(git rev-parse --abbrev-ref HEAD)}"
LOCAL="$(git rev-parse --short HEAD)"

bleu "Dépôt BatiChif → publication GitHub"
echo "  dossier local  : $(pwd)"
echo "  branche        : $BRANCHE"
echo "  dernier commit : $LOCAL $(git log -1 --format=%s)"
echo "  destination    : $DEPOT"
echo

# ---------------------------------------------------------------- diagnostic
if ! git remote get-url origin >/dev/null 2>&1; then
  echo "→ ajout du dépôt distant « origin »"
  git remote add origin "$DEPOT"
elif [ "$(git remote get-url origin)" != "$DEPOT" ]; then
  echo "→ « origin » pointe ailleurs, mise à jour"
  git remote set-url origin "$DEPOT"
fi

echo "→ lecture de l'état distant (sans écrire)…"
if git ls-remote --exit-code "$DEPOT" >/dev/null 2>&1; then
  DISTANT_OK=1
  git fetch --quiet origin || true
else
  DISTANT_OK=0
  jaune "  Le dépôt distant est vide ou inaccessible en lecture."
fi

if [ "$DISTANT_OK" = "1" ] && git rev-parse --verify --quiet "origin/$BRANCHE" >/dev/null; then
  REMOTE_HEAD="$(git rev-parse --short "origin/$BRANCHE")"
  echo "  origin/$BRANCHE : $REMOTE_HEAD $(git log -1 --format=%s "origin/$BRANCHE")"
  if git merge-base --is-ancestor "origin/$BRANCHE" HEAD 2>/dev/null; then
    AVANCE=$(git rev-list --count "origin/$BRANCHE..HEAD")
    echo "  avance de $AVANCE commit(s) : mise à jour simple (fast-forward)."
    BESOIN_FORCE=0
  elif git merge-base --is-ancestor HEAD "origin/$BRANCHE" 2>/dev/null; then
    echo "  Rien à publier : le dépôt distant est déjà à jour."
    BESOIN_FORCE=0
  else
    rouge "  Les historiques sont indépendants (dépôt distant créé par « Add files via upload »)."
    echo "  → il faut remplacer la branche distante : option --force"
    BESOIN_FORCE=1
  fi
else
  BESOIN_FORCE=0
fi

echo
echo "  fichiers suivis : $(git ls-files | wc -l) · taille du dépôt : $(du -sh .git | cut -f1)"
echo

# ---------------------------------------------------------------- publication
if [ "$PUBLIER" = "0" ]; then
  jaune "Diagnostic seulement : rien n'a été publié."
  echo
  echo "Pour publier, relancez avec --publier :"
  echo "    ./scripts/publier-github.sh --publier${BESOIN_FORCE:+ --force}"
  echo
  echo "Ou, à la main (une seule commande) :"
  echo "    git push -u origin $BRANCHE$([ "${BESOIN_FORCE:-0}" = "1" ] && echo " --force-with-lease")"
  echo
  echo "Avec un jeton personnel (sans le stocker) :"
  echo "    GITHUB_TOKEN=… ./scripts/publier-github.sh --publier --force"
  exit 0
fi

if [ "${BESOIN_FORCE:-0}" = "1" ] && [ "$FORCE" = "0" ]; then
  rouge "Publication refusée : les historiques sont indépendants."
  echo "  Vérifiez ce que contient le dépôt distant, puis relancez avec --force :"
  echo "    ./scripts/publier-github.sh --publier --force"
  exit 1
fi

ARGS=(push -u origin "$BRANCHE")
if [ "${BESOIN_FORCE:-0}" = "1" ]; then
  ARGS+=(--force-with-lease)
fi

if [ -n "${GITHUB_TOKEN:-}" ]; then
  echo "→ publication avec le jeton fourni (il n'est pas enregistré)…"
  # le jeton ne vit que dans cette commande : rien n'est écrit dans .git/config
  URL_JETON="https://x-access-token:${GITHUB_TOKEN}@${DEPOT#https://}"
  CMD=(push -u "$URL_JETON" "$BRANCHE")
  [ "${BESOIN_FORCE:-0}" = "1" ] && CMD+=(--force-with-lease)
  git "${CMD[@]}"
  # on remet « origin » proprement, sans jeton
  git remote set-url origin "$DEPOT"
else
  echo "→ publication avec les identifiants de la machine…"
  git "${ARGS[@]}"
fi

vert "Publié : $DEPOT ($BRANCHE)"
echo "Ouvrez https://github.com/EngManu/BatiChif pour vérifier."

if [ "${BESOIN_FORCE:-0}" = "1" ]; then
  echo
  echo "Rappel : la branche main distante a été remplacée par l'historique complet."
  echo "Les anciens commits « Add files via upload » restent visibles dans l'onglet"
  echo "Commits du dépôt distant tant que GitHub ne les purge pas, et le fichier"
  echo "distant d'origine peut être récupéré à tout moment :"
  echo "    git fetch ancien 2>/dev/null || git fetch "$DEPOT" d7c09b5"
fi
