# Guide d'utilisation

BatiChif s'ouvre d'un double-clic sur `dist/BatiChif.html`. Rien à installer,
rien à télécharger, aucune connexion. Au premier lancement, la plateforme
fabrique un dossier de démonstration (maison de 120 m²) pour que tout soit
lisible immédiatement.

---

## 1. Dépôt — décrire le projet

- **Déposer un plan** : image (PNG, JPG) ou PDF. La plateforme détecte
  l'emprise, les murs, les ouvertures et découpe les pièces. Pour un PDF,
  chaque page est lue en local (pdf.js embarqué).
- **Échelle** : si le plan n'est pas coté, saisir les pixels par mètre. Un écart
  d'échelle de 2 % suffit à fausser un métré : vérifier sur deux cotes
  indépendantes.
- **Descriptif et CCTP** : ce sont eux qui pilotent les agents. Exemple utile :
  *« maison 120 m², 3 chambres, murs béton banché, dalle 15 cm, toiture tuile,
  isolation RE 2020, électricité, plomberie, VMC, VRD »*.
- **Lancer le chiffrage** : la chaîne analyse → agents → métré → prix → planning
  → documents s'exécute en local.
- **Historique et portefeuille** : chaque chiffrage est archivé ; on peut
  reprendre un dossier, comparer plusieurs projets dans une analyse de
  portefeuille (PDF ou Excel).

## 2. Métré — vérifier avant de chiffrer

Le métré affiche les quantités par pièce et par lot. Toute quantité doit
pouvoir répondre à trois questions : **d'où vient-elle**, **quelle formule**,
**quel plan**. Les quantités sans formule sont signalées par l'audit.

## 3. Chiffrage — construire le prix

Par lot (00 à 10), chaque ouvrage porte ses lignes (désignation, unité,
quantité, prix unitaire, total). Le pied de page donne HT, TVA et TTC.

La cascade utilisée est :

```
déboursé sec × (1 + frais de chantier) × (1 + bénéfice)   → prix de vente HT
```

Les pourcentages se **composent**, ils ne s'additionnent pas : c'est l'erreur
la plus fréquente en chiffrage (voir `skills/chiffrage-dqe/SKILL.md`).

## 4. Compétences — passer le dossier au crible métier

L'onglet **Compétences** liste les 27 fiches. Deux façons de travailler :

- **Appliquer les suggestions** : la plateforme retient les fiches pertinentes
  d'après le descriptif et les lots réellement chiffrés.
- **Choisir à la main**, fiche par fiche.

Une fiche appliquée ouvre sa **méthode**, ses **formules**, ses **ratios** et sa
**checklist de points de contrôle** (bloquant / majeur / mineur). Cocher un
point, c'est acter qu'on l'a vérifié : l'avancement se suit et les points
restants alimentent l'audit. Chaque fiche s'exporte en Markdown (`⬇ Fiche`).

## 5. Audit — savoir si le dossier peut sortir

L'audit ne juge pas la justesse des prix : il vérifie la **cohérence**.

| Contrôle | Exemple de constat |
| --- | --- |
| Complétude | lot annoncé dans le descriptif et non chiffré ; ouvrage sans ligne |
| Prix et quantités | prix unitaire à zéro ; quantité nulle |
| Arithmétique | total qui ne correspond pas à la somme des lignes ; TVA incohérente |
| Marge | frais de chantier < 3 % ; marge sur vente < 8 % ; bénéfice négatif |
| Ratios | prix au m² hors plage ; ratio murs/sol anormal |
| Cohérence | ouvrages en doublon |
| Marché | mentions manquantes (assurance, validité, acompte, délai, garanties) |
| Planning | tâche sans durée ; fin prévisionnelle |
| Compétences | points de contrôle non traités |

Sortie : un score sur 100, une mention **A / B / C / D**, et la liste des
constats classés par gravité, chacun avec une action et une référence.
Le rapport s'exporte en **Markdown** (à joindre au dossier) ou en **CSV**
(à traiter dans un tableur).

> Le score n'est qu'un indicateur : un seul constat *bloquant* interdit la
> diffusion, même si le score reste élevé.

## 6. Documents — ce qui sort de la plateforme

- **Dossier complet (PDF)** : devis, DQE, CCTP, planning, mentions, conditions.
- **DQE / DPGF (CSV, Excel)** : bordereau prêt à être repris dans un marché.
- **Plan de repérage (PNG)** : pièces colorées, cotes, légende.
- **Analyse de portefeuille (PDF, Excel)** : comparaison de plusieurs dossiers.

Tous les montants restent modifiables dans l'aperçu avant export : une ligne de
prix se corrige dans le document lui-même.

## 7. Profil — l'entreprise dans la machine

Raison sociale, SIRET, taux horaires par métier, coefficient départemental,
frais de chantier, bénéfice, TVA, trame documentaire (mentions, garanties,
délai), prix personnalisés (import CSV `ref;designation;unite;pu`).

C'est ce profil qui rend les prix « les vôtres » — et c'est lui que l'audit
contrôle sur les mentions obligatoires.

---

## Trois conseils qui évitent des erreurs

1. **Renseigner la surface de plancher.** Sans elle, ni ratios ni prix au m² :
   l'audit le dit, mais autant le faire d'entrée.
2. **Ne jamais laisser un prix à zéro.** Une ligne à 0 rend l'offre ambiguë :
   soit on chiffre, soit on retire la ligne et on l'exclut explicitement.
3. **Cocher les points de contrôle au fur et à mesure.** Une checkliste remplie
   à la fin ne sert à rien : elle se coche pendant qu'on vérifie.

## Piège classique, en une ligne

> 1 000 € de déboursé, 8 % de frais, 5 % de bénéfice :
> **1 134 €** (1 000 × 1,08 × 1,05) et non 1 130 € (1 000 × 1,13).
> Soit 12 points de marge qui s'évaporent sur chaque affaire.
