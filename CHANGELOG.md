# Journal des modifications

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ;
le projet suit une version simple MAJEUR.MINEUR.CORRECTIF.

## [1.4.0] — 2026-12-15

### Modifié
- L'onglet « Plan & métré » devient **« Plan »** et remonte **avant Métré** :
  l'ordre des onglets suit le travail (Dépôt → Plan → Métré → Chiffrage).
- Onglet Plan allégé : trois panneaux repliables (Locaux, Propriétés, Tableaux),
  bouton **⛶ Plan seul**, tableaux repliés par défaut.
- Fenêtre de paramètres du plan **compacte** et découpée en quatre sections
  pliables (affaire, échelle, hypothèses, remise à zéro).
- Panneau de propriétés en blocs pliables, avec une rubrique
  **« Éléments de métré de ce local »** et un lien direct vers l'onglet Métré.

### Ajouté
- **Plan vierge** : modéliser un plan sans fichier (largeur × profondeur ×
  échelle), grille au mètre, dessin des pièces, chiffrage par défaut identique.
- **Détail du plan** dans l'onglet Métré (sol, périmètre, murs, plafond,
  plinthes, ouvertures par local) avec retour **✎ Modifier** vers le plan.
- **Planning éditable** : durée et nom modifiables, ajout de tâche, ajout de
  jalon (durée 0), suppression, réordonnancement, dates et Gantt recalculés.
- **Compétences** : *Appliquer toutes* / *Annuler toutes*, case de sélection par
  fiche, *Tout plier* / *Tout déplier*, pliage fiche par fiche (pliées par défaut).
- **Navigation transversale** `App.ui.allerA()` : chaque constat d'audit a un
  bouton **Corriger →** qui ouvre l'onglet et surligne la zone à modifier ;
  chaque point d'arbitrage un bouton **Aller à la zone à régler →**.
- `tests/test_ergonomie.py` : 55 contrôles navigateur sur ces parcours.

## [1.1.0] — 2026-12-14

### Ajouté
- **27 compétences métier** au format ouvert Agent Skills
  (`skills/<id>/SKILL.md`) : métré, gros œuvre, enveloppe, second œuvre,
  lots techniques, réglementaire, exécution. Méthode, formules, points de
  contrôle gradués, ratios, erreurs fréquentes, questions à poser.
- **Source unique** `src/data/competences/*.json` : `build.py` l'injecte dans
  la plateforme, `scripts/generer_skills.py` en génère les `SKILL.md`.
- Onglet **Compétences** : application des fiches au projet, suggestions
  automatiques, checklists cochables, exports Markdown par fiche.
- Onglet **Audit** : score de préparation, mention A/B/C/D, constats gradués
  avec action et référence (complétude, prix, arithmétique, marge, ratios,
  doublons, mentions du devis, planning, points de contrôle métier),
  rapports Markdown et CSV.
- **Moteur Python** sans dépendance : `quantites.py`, `prix.py`, `planning.py`
  (chemin critique, jours fériés français), `audit.py`.
- CLI `scripts/batchif.py` : `audit`, `dqe`, `prix`, `metre`, `planning`, `skills`.
- 24 tests (`tests/test_moteur.py`), validation du format Agent Skills
  (`scripts/validate_skills.py`), CI GitHub Actions.
- Documentation : architecture, guide utilisateur, sources et limites,
  publication sur GitHub.

### Modifié
- Le dépôt passe d'un fichier HTML unique à un projet source assemblé :
  `src/` → `dist/BatiChif.html` via `build.py`.
- `src/js/stockage.js` : si `localStorage` est indisponible (aperçu en iframe
  sandboxée, navigation privée stricte), la plateforme bascule sur un stockage
  en mémoire au lieu de lever une `SecurityError`.
- Les onglets additionnels sont gérés par `src/js/onglets.js`, sans toucher au
  cœur de l'interface.

### Notes
- Le projet JSON embarque désormais `skills: { appliquees, coches }` ; les
  dossiers exportés avant cette version restent lisibles (champ optionnel).

## [1.0.0] — version d'origine

- Plateforme BatiChif v6 : dépôt de plan, métré, chiffrage, arbitrage,
  planning, documents, équipe, profil, base de prix, historique et portefeuille.
