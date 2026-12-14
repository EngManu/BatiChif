# BatiChif

**Métré, chiffrage, audit et planning BTP — une plateforme autonome, un registre de compétences métier, un moteur de calcul vérifiable.**

BatiChif existe en trois pièces qui se complètent et se testent séparément :

| Pièce | Ce que c'est | Où |
| --- | --- | --- |
| **La plateforme** | Un fichier HTML unique, hors ligne, qui lit un plan, produit un métré, un DQE, un planning, un audit et des documents (PDF/Excel). Aucun serveur, aucune installation, aucune donnée qui sort de la machine. | [`dist/BatiChif.html`](dist/BatiChif.html) |
| **Les compétences** | 27 fiches métier au format ouvert **Agent Skills** : méthode, formules, points de contrôle, ratios, erreurs fréquentes. Utilisables par un humain, par la plateforme (onglet *Compétences*) et par n'importe quel agent. | [`skills/`](skills/) |
| **Le moteur** | L'arithmétique, en Python, sans dépendance : quantités, cascade de prix, planning et chemin critique, audit. Les mêmes règles que la plateforme, utilisables en ligne de commande et en CI. | [`scripts/moteur/`](scripts/moteur/) |

---

## Démarrage rapide

```bash
# 1. La plateforme : ouvrir le fichier, c'est tout
open dist/BatiChif.html          # macOS
xdg-open dist/BatiChif.html      # Linux
# Windows : double-clic

# 2. La reconstruire depuis les sources (après modification)
python3 build.py --check

# 3. Le moteur, en ligne de commande
python3 scripts/batchif.py audit examples/projet-demo.json
python3 scripts/batchif.py prix --ds 1000 --fg 8 --benefice 5 --tva 20
python3 scripts/batchif.py planning
python3 scripts/batchif.py dqe examples/projet-demo.json --csv dqe.csv

# 4. Les tests
python3 -m pytest tests -q
```

Aucune dépendance Python. Le navigateur n'a besoin de rien : le PDF (pdf.js),
les styles et les données sont embarqués dans le fichier.

---

## Arborescence

```
BatiChif/
├── dist/BatiChif.html            ← la plateforme assemblée (à diffuser)
├── src/
│   ├── head.html, body.html      ← squelette de la page
│   ├── style.css                 ← feuille de style unique
│   ├── js/                       ← modules : data, core, plan, agents, pipeline,
│   │                               planning, docs, excel, equipe, base, historique,
│   │                               skills, audit, onglets, ui, main
│   ├── js/vendor/                ← pdf.js + worker (base64), embarqués
│   └── data/competences/         ← SOURCE UNIQUE des 27 compétences (JSON)
├── skills/<id>/SKILL.md          ← généré depuis src/data/competences (Agent Skills)
├── scripts/
│   ├── generer_skills.py         ← JSON → skills/, et le catalogue
│   ├── validate_skills.py        ← conformité au format Agent Skills
│   ├── batchif.py                ← CLI : audit, dqe, prix, metre, planning, skills
│   └── moteur/                   ← quantites.py, prix.py, planning.py, audit.py
├── tests/test_moteur.py          ← 24 tests (aucune dépendance)
├── examples/projet-demo.json     ← dossier complet exporté depuis la plateforme
├── references/                   ← index des normes, limites et sources
├── docs/                         ← architecture, guide, sources, mise sur GitHub
├── build.py                      ← assemble tout en un seul fichier HTML
└── .github/workflows/ci.yml      ← build + tests + validation des skills
```

**Une seule source de vérité.** Les compétences sont écrites une fois dans
`src/data/competences/*.json` ; `build.py` les injecte dans la plateforme,
`generer_skills.py` en fait des `SKILL.md`. On ne maintient jamais deux copies.

---

## Les 27 compétences

| Famille | Compétences |
| --- | --- |
| **Études & métré** | `metre-plans`, `chiffrage-dqe`, `dpgf-marche`, `ao-dce-analyse`, `variantes-arbitrage` |
| **Gros œuvre** | `terrassements`, `fondations-dtu13`, `beton-arme-dtu21`, `maconnerie-dtu20`, `dallages-planchers` |
| **Enveloppe** | `charpente-couverture`, `etancheite-dtu43`, `isolation-re2020`, `menuiseries-dtu36`, `facades-ravalement` |
| **Second œuvre** | `revetements-sols`, `peinture-finitions` |
| **Lots techniques** | `plomberie-sanitaire`, `cvc-ventilation`, `electricite-nfc15100`, `courants-faibles-domotique` |
| **Réglementaire & sécurité** | `accessibilite-pmr`, `securite-sps` |
| **Exécution & gestion** | `planning-ordonnancement`, `suivi-financier-chantier`, `dechets-economie-circulaire`, `sous-traitance-achats` |

Chaque fiche contient : quand l'utiliser (et quand ne pas l'utiliser), les
entrées nécessaires, la méthode en étapes, les **formules de métré**, les
**points de contrôle** gradués (bloquant / majeur / mineur) avec leur référence
(DTU, NF C 15-100, RE 2020, Code du travail…), les ratios de contrôle, les
erreurs fréquentes, les questions à poser et les livrables.

Catalogue complet : [`skills/README.md`](skills/README.md).

### Aperçu

| Onglet Compétences | Onglet Audit |
| --- | --- |
| ![Compétences](docs/captures/competences.png) | ![Audit](docs/captures/audit.png) |

---

## Comment on utilise les compétences

### Dans la plateforme

Onglet **Compétences** → *Appliquer les suggestions* : les fiches pertinentes
(repérées par le descriptif et par les lots réellement chiffrés) sont attachées
au projet. Chaque point de contrôle devient une case à cocher, et les points
non traités remontent dans l'onglet **Audit**.

### Avec un agent (Claude Code, Copilot, Cursor, Codex, Gemini…)

Le format Agent Skills est un standard ouvert : un dossier par compétence, un
`SKILL.md` avec un frontmatter `name` + `description`.

```bash
# Claude Code / Copilot / Cursor / Codex : dossier projet .agents/skills
mkdir -p .agents/skills && cp -R skills/* .agents/skills/

# ou le dossier attendu par votre outil :
#   .claude/skills/     Claude Code        .github/skills/     Copilot
#   .agents/skills/     Codex, Cursor, Gemini CLI
```

Puis demandez simplement, par exemple : *« Chiffre les fondations d'une maison
de 10 × 8 m, sol portant 2 bars, hors gel 0,60 m »* — l'agent charge la fiche
`fondations-dtu13` et suit sa méthode.

---

## Ce que fait la plateforme

| Onglet | Ce qu'on y fait |
| --- | --- |
| **Dépôt** | Déposer un plan (image ou PDF), décrire le projet, lancer le chiffrage, voir l'historique et le portefeuille. |
| **Métré** | Quantités par pièce et par lot, plan de repérage, édition des lignes. |
| **Chiffrage** | DQE par lot, décomposition, totaux HT / TVA / TTC, marge et frais. |
| **Arbitrage** | Points de vigilance, variantes, écarts. |
| **Planning** | Gantt, durées, jalons, charge. |
| **Documents** | Dossier complet, DQE/DPGF, CCTP, synthèse — PDF et Excel. |
| **Équipe** | Revue de projet par échelons (contrôle croisé). |
| **Profil** | Identité, taux horaires, coefficients, TVA, mentions du devis. |
| **Base** | Prix unitaires, gabarits d'ouvrages, sources. |
| **Compétences** | 27 fiches métier : méthode, formules, checklists, ratios. *(ajout)* |
| **Audit** | Score de préparation, constats gradués, rapport Markdown/CSV. *(ajout)* |

## Ce que BatiChif ne fait pas

- Il ne **signe** aucun calcul : une note de calcul structurelle, une étude
  géotechnique ou un dimensionnement réglementaire restent à produire par un
  bureau d'études.
- Il ne **certifie** aucun prix. Les prix et ratios livrés sont **indicatifs et
  non contractuels** : ils doivent être remplacés par la base de l'entreprise
  (onglet *Base*, import CSV `ref;designation;unite;pu`).
- Il ne remplace pas la **relecture humaine** : l'audit vérifie la cohérence,
  pas la justesse.
- Il n'interroge **aucun service externe** : tout se passe dans le navigateur,
  le projet est stocké dans le `localStorage`.

---

## Qualité

```bash
python3 build.py --check              # assemblage + contrôles de structure
python3 scripts/validate_skills.py    # conformité Agent Skills (name/description/liens)
python3 -m pytest tests -q            # 24 tests du moteur
python3 scripts/generer_skills.py --verifier   # les SKILL.md sont-ils à jour ?
```

La CI (`.github/workflows/ci.yml`) exécute ces quatre commandes à chaque push.

## Licence et sources

Code sous licence **MIT** (voir [`LICENSE`](LICENSE)).
pdf.js est sous Apache 2.0 (Mozilla Foundation), embarqué tel quel.
Les références normatives citées (DTU, NF C 15-100, RE 2020, Code du travail)
sont citées pour mémoire et ne sont pas reproduites : voir
[`references/normes-dtu.md`](references/normes-dtu.md) et
[`docs/SOURCES.md`](docs/SOURCES.md).

> **Avertissement** — Les informations, formules et ratios de ce dépôt sont des
> outils d'aide à l'estimation. Ils ne constituent ni un conseil juridique, ni un
> avis technique, ni un engagement de prix. Toute utilisation sur un marché réel
> exige la vérification par un professionnel qualifié et l'application des
> pièces contractuelles du projet.
