# Backlog (mis à jour le 2026-10-20)

Prochain identifiant libre : **T-0023**

| ID | Statut | Prio | Titre |
|----|--------|------|-------|
| [T-0020](T-0020-dpe-2187E0982013C.md) | TODO | P2 | Comprendre l'écart de +25 % du DPE 2187E0982013C |
| [T-0021](T-0021-altitude-combinaisons.md) | TODO | P2 | Altitude > 800 m impossible en H1a/H2a/H2b : message et choix filtré |
| [T-0001](T-0001-mobile-theme-sombre.md) | TODO | P2 | UI mobile et thème sombre |
| [T-0003](T-0003-ecs-multiples.md) | IDEA | P2 | ECS multiples |
| [T-0004](T-0004-caracs-saisies-generateurs.md) | IDEA | P2 | Chaudières saisies à la plaque, générateurs génériques |
| [T-0005](T-0005-clim-pv-solaire.md) | IDEA | P3 | Climatisation, PV, solaire |
| [T-0006](T-0006-verandas-u-saisis.md) | IDEA | P3 | Vérandas, U saisis |
| [T-0007](T-0007-geometrie-fine.md) | IDEA | P3 | Masques solaires, mitoyens, plafonds/planchers multiples |
| [T-0016](T-0016-completer-catalogue-generateurs.md) | IDEA | P3 | Compléter le catalogue de générateurs (PAC hybrides, etc.) |
| [T-0022](T-0022-suivi-assouplissement-location.md) | IDEA | P3 | Suivre le projet d'assouplissement des interdictions de location |
| [T-0018](T-0018-valider-mode-simple-ademe.md) | IDEA | P2 | Valider le mode simple sur les DPE ADEME open data |

## En cours
(rien)

## Terminé
- T-0010 + T-0011 — Panneau « Évolutions réglementaires » : coefficients 2,3 / 1,9 / 1,7 datés et échéances de location G 2025, F 2028, E 2034 (284 tests) — 2026-10-20
- T-0009 — Champs incertains (≈) et fourchette de résultats ; couverture DPE réels 94 % avec la marge du modèle (267 tests) — 2026-10-20
- T-0008 — Mode simple (13 questions) / avancé, bascule, persistance du mode (230 tests) — 2026-10-20
- T-0019 — Sauvegarde localStorage, export/import JSON, réinitialisation du formulaire (197 tests) — 2026-10-20
- T-0017 — Ponts thermiques : EP ±10 % 46 -> 49/50, biais +1,8 % -> −0,4 % — 2026-10-20
- T-0013 — Validation DPE réels automatisée (`npm run validate`, baseline, analyse des écarts) — 2026-10-20
- T-0002 — Catalogues FAM/ECS_FAM contrôlés contre enums.js (37 tests) — 2026-10-20
- T-0015 — Logique du formulaire extraite dans `src/form.mjs` et testée (124 tests) — 2026-10-20
- T-0014 — Script d'archive de déploiement (`node package_deploy.mjs`) — 2026-10-20
- T-0012 — Tests unitaires de `src/` (68 tests, `npm test`) — 2026-10-20

## Pitch produit (2026-10-20)
Modes simple/avancé (T-0008) ; fourchettes sur champs incertains (T-0009) ; résultats par année réglementaire (T-0010) et réglementations à venir (T-0011) ; robustesse : fonctions testées (T-0012) et éprouvées sur DPE réels (T-0013).
Ordre conseillé : le cœur du pitch est fait ; restent T-0021 (altitude), T-0018 (mode simple vs ADEME), T-0020 (DPE à +25 %), T-0001 (mobile / thème sombre) et les cas exclus T-0003..T-0006.

## Reprise
État de référence : `npm run validate` (voir `validation/README.md`) : EP ±10 % 49/50, même classe 39/50. Tests : `npm test` (284), `npm run validate`.