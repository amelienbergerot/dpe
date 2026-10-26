# T-0073 — Aide : surface habitable, plancher bas et toiture

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** question de l'utilisateur du 2026-10-26 (« mesurer la surface pièce par pièce ou juste le plancher de la maison ? »)
- **Dépendances :** T-0070, T-0072

## Décisions / tests / problèmes
- **Réponse** : l'outil demande la surface habitable totale (pas pièce par pièce : on la reprend d'un document, sinon on additionne les pièces mesurées côté intérieur) ; le plancher bas est l'emprise au sol du niveau bas, pas la surface habitable.
- **Mesure sur les DPE réels** (`scratch_debug/surface_plancher.mjs`, 612 XML et fixtures) : surface du plancher bas / surface habitable = 1,00 à un niveau (quartiles 0,96 à 1,03, 235 maisons), 0,61 à deux niveaux (0,54 à 0,71, 376), 0,47 à trois niveaux et plus (0,41 à 0,55, 118) ; toitures et plafonds : 1,00, 0,62, 0,50.
- Textes mis à jour : aides « Le logement », « Plancher bas » et « Toiture et plafond » (`src/aides.mjs`).
