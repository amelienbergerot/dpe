# Backlog (mis à jour le 2026-10-20)

Prochain identifiant libre : **T-0035**

| ID | Statut | Prio | Titre |
|----|--------|------|-------|
| [T-0001](T-0001-mobile-theme-sombre.md) | TODO | P2 | UI mobile et thème sombre |
| [T-0031](T-0031-arrete-11-juin-2026.md) | IDEA | P3 | Suivre l'arrêté du 11 juin 2026 (A0, renouvelables) |
| [T-0022](T-0022-suivi-assouplissement-location.md) | IDEA | P3 | Suivre le projet d'assouplissement des interdictions de location |

## En cours
(rien)

## Terminé
- T-0028 — Pignons : hauteur au faîtage (mode avancé), mesure en mode simple (427 tests) — 2026-10-20
- T-0016 — Catalogue de chauffage complété (poêles bouilleurs et fioul/GPL/charbon, PAC eau glycolée, air chaud, radiateurs gaz, émetteurs électriques) ; PAC hybrides et génériques écartés (418 tests) — 2026-10-20
- T-0023 — Ponts thermiques du mode simple : analysée puis clôturée sans changement (CANCELLED : l'écart restant est de la dispersion, pas un biais) — 2026-10-20
- T-0025 — Véranda / loggia fermée : 93/102 maisons à ±10 % sur DPE réels (412 tests) — 2026-10-20
- T-0027 — Relecture finale (doublon roundtrip supprimé, scripts obsolètes retirés, dist/ non versionné, README, CLAUDE.md) — 2026-10-20
- T-0024 — Climatisation (solaire thermique écarté : 2 %) ; 91/97 maisons à ±10 % sur DPE réels (386 tests) — 2026-10-20
- T-0026 — Chauffage à plusieurs générateurs (salle de bain électrique, relève de PAC) : 85/89 maisons à ±10 % sur DPE réels (376 tests) — 2026-10-20
- T-0007 — Maison mitoyenne (mode simple), adjacences mitoyennes (mode avancé) ; masques écartés (364 tests) — 2026-10-20
- T-0004 — Caractéristiques de générateurs saisies (puissance, SCOP / COP) : 74/76 maisons à ±10 % sur DPE réels (359 tests) — 2026-10-20
- T-0006 — U saisis (portes, murs, planchers, toiture) : 66/66 maisons à ±10 % sur DPE réels (350 tests) — 2026-10-20
- T-0003 — Plusieurs productions d'eau chaude : 56/56 maisons à ±10 % sur DPE réels (336 tests) — 2026-10-20
- T-0005 — Photovoltaïque (builder, formulaire, mode simple, résultat, sauvegarde) ; clim et solaire thermique : T-0024 (323 tests) — 2026-10-20
- T-0018 — Mode simple validé sur l'open data ADEME : étiquette à ±1 classe pour 88 % de 641 maisons hors échantillon (309 tests) — 2026-10-20
- T-0020 — Enduit isolant sur mur ancien : EP à ±10 % 49 -> 50/50 sur DPE réels (295 tests) — 2026-10-20
- T-0021 — Altitude > 800 m : choix filtré selon la zone, message clair, test exhaustif (292 tests) — 2026-10-20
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
Ordre conseillé : le cœur du pitch est fait ; restent T-0018 (mode simple vs ADEME), T-0020 (DPE à +25 %), T-0001 (mobile / thème sombre) et les cas exclus T-0003..T-0006.

## Reprise
État de référence : `npm run validate` (voir `validation/README.md`) : EP ±10 % 92/102, même classe 76/102 (moteur 1.9.0). Tests : `npm test` (462), `npm run validate`.