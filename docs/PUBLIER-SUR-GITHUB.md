# Publier BatiChif sur GitHub

Dépôt visé : **https://github.com/EngManu/BatiChif.git**

État au moment de la préparation (15 décembre 2026) :

| | |
| --- | --- |
| Dépôt local | 104 fichiers suivis, dernier commit `df03e26` (v1.4) |
| Dépôt distant | 8 fichiers seulement (`README.md`, `build.py`…), 2 commits « Add files via upload », dernier `d7c09b5` |
| Historiques | **indépendants** — le distant n'est pas un ancêtre du local |
| Conséquence | un `git push` simple est refusé : il faut **remplacer** `main` (`--force-with-lease`) ou pousser une branche puis fusionner |

Le dépôt distant est **public** (lecture sans identifiant), mais **écrire demande une
authentification** : c'est la seule chose qui manque pour publier depuis cette
machine. Trois façons de le faire, au choix.

---

## Méthode 1 — le script fourni (recommandé)

```bash
cd "Agent IA/BatiChif"

# 1. Diagnostic : rien n'est publié, le script explique l'écart
./scripts/publier-github.sh

# 2. Publication, une fois l'authentification en place (voir ci-dessous)
./scripts/publier-github.sh --publier --force
```

Le script : vérifie le dépôt distant, compare les historiques, refuse de forcer
sans `--force`, n'écrit jamais de jeton sur le disque, et rappelle l'URL à ouvrir
à la fin.

## Méthode 2 — identifiants déjà configurés (le plus sûr)

Aucun secret ne circule dans la conversation ni dans un fichier.

```bash
# a) avec GitHub CLI (installe les identifiants pour git)
gh auth login                 # GitHub.com → HTTPS → connexion dans le navigateur
gh auth setup-git

# b) puis
cd "Agent IA/BatiChif"
git remote set-url origin https://github.com/EngManu/BatiChif.git
git push -u origin main --force-with-lease
```

Variante SSH, si une clé est déjà enregistrée sur le compte :

```bash
git remote set-url origin git@github.com:EngManu/BatiChif.git
git push -u origin main --force-with-lease
```

## Méthode 3 — jeton personnel, utilisé une seule fois

Créez un jeton *fine-grained* limité au dépôt `EngManu/BatiChif`, droit
**Contents: Read and write** (Settings → Developer settings → Personal access
tokens). Puis :

```bash
cd "Agent IA/BatiChif"
GITHUB_TOKEN=github_pat_… ./scripts/publier-github.sh --publier --force
```

Le jeton n'est utilisé que le temps de la commande : le script remet ensuite
`origin` sur l'URL sans jeton. **Ne collez jamais un jeton dans une conversation
ou dans un fichier du dépôt.**

---

## Ce que la publication remplace

Le dépôt distant ne contient que 8 fichiers déposés à la main. Le dépôt local
contient tout le projet :

```
docs/  examples/  references/  scripts/  skills/  src/  tests/
dist/BatiChif.html      ← la plateforme, un seul fichier
.github/workflows/ci.yml ← intégration continue (24 tests)
```

`--force-with-lease` remplace donc la branche `main` distante par l'historique
complet (5 commits : `12ae5c9` → `df03e26`). Les anciens commits « Add files via
upload » restent consultables dans l'onglet *Commits* du dépôt distant ; ils ne
sont pas perdus côté GitHub tant que la purge automatique ne les a pas enlevés.

### Vous préférez ne rien remplacer ?

Poussez une branche et fusionnez par une *pull request* :

```bash
git push origin v1.4          # la branche v1.4 existe déjà localement
```

Puis, sur GitHub : **Compare & pull request** → `v1.4` → `main` → **Merge**.
L'historique d'origine est alors conservé, avec la v1.4 par-dessus.

---

## Vérifier que la publication a réussi

```bash
git ls-remote https://github.com/EngManu/BatiChif.git | head -3
```

La ligne `refs/heads/main` doit renvoyer le commit `df03e26` (ou celui de la
branche poussée). En ligne de commande, contrôle complet :

```bash
git clone https://github.com/EngManu/BatiChif.git /tmp/verif
cd /tmp/verif && python3 -m pytest tests -q      # 24 passed
python3 build.py --check                         # 23 blocs script
```

Sur GitHub, la page du dépôt doit afficher le README, le dossier `skills/` avec
ses 27 fiches et `dist/BatiChif.html`. L'onglet **Actions** exécute la CI
(`.github/workflows/ci.yml`).

---

## Si vous n'avez pas d'accès en écriture

Le jeton ou la connexion `gh` doit appartenir à un compte qui administre
`EngManu/BatiChif`, ou à un collaborateur avec le droit *Write*. À défaut :

1. **Fork** : dupliquez le dépôt sur votre compte, poussez-y la v1.4, puis ouvrez
   une *pull request* vers `EngManu/BatiChif`.
2. **Archive** : `BatiChif-1.4.0.zip` (dossier 06 du Drive) contient l'arborescence
   complète, `BatiChif-1.4.0.bundle` l'historique Git clonable :

```bash
git clone BatiChif-1.4.0.bundle BatiChif
cd BatiChif && git remote set-url origin https://github.com/EngManu/BatiChif.git
git push -u origin main --force-with-lease
```

---

## Raccourci : deux commandes, rien d'autre

```bash
gh auth login && gh auth setup-git
cd "Agent IA/BatiChif" && ./scripts/publier-github.sh --publier --force
```

## Mettre l'application en ligne (GitHub Pages)

Le dépôt contient déjà ce qu'il faut : `index.html` à la racine (copie exacte de
`dist/BatiChif.html`, produite par `python3 build.py --pages`), `.nojekyll` et une
page `404.html` qui ramène vers l'application.

Activation, une seule fois :

1. https://github.com/EngManu/BatiChif/settings/pages
2. **Source** : *Deploy from a branch* · **Branch** : `main` · **Folder** : `/ (root)`
3. **Save** — la publication prend une à deux minutes.

Adresse obtenue : **https://engmanu.github.io/BatiChif/**

> `index.html` est servi à la racine du site : l'URL courte ouvre directement
> l'application, sans passer par `/dist/`. La copie est vérifiée en CI
> (`git diff --exit-code -- dist/BatiChif.html index.html`) : impossible d'oublier
> de la régénérer après une modification des sources.

Ne pas oublier, après toute modification de `src/` :

```bash
python3 build.py --pages     # ou : make pages
git add dist/BatiChif.html index.html && git commit -m "…" && git push
```

