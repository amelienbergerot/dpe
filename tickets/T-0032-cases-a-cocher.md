# T-0032 — Contrôle du comportement des cases à cocher

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0029

## Contexte / pourquoi
Demande utilisateur (2026-10-20) : vérifier que toutes les cases à cocher ont le bon comportement.

## Critères d'acceptation
- Chaque case modifie le calcul, ou l'interface explique pourquoi elle ne le fait pas.
- Tests.

## Journal / décisions
- Mesure (`scratch_debug/checkbox_effets*.mjs`) de l'effet de chaque case de part et d'autre.
- **Sans effet réel, corrigé** : « Régulation pièce par pièce » (émetteurs électriques) : le moteur déduit le rendement de régulation du type d'émetteur, jamais de ce drapeau -> case retirée, phrase d'explication. « Véranda » cochée sans mur « Donne sur véranda » : sans effet silencieux -> avertissement dans la section (l'inverse était déjà refusé par `validate`).
- **Effet conditionnel, expliqué** : ventouse et « hors volume chauffé » (chauffage) ne jouent que sur les pertes à l'arrêt récupérables (chaudières anciennes) ; climatisation nulle hors zones chaudes (déjà dit dans l'aide).
- Eau chaude : « Hors volume » prime sur « réseau long » (traité dans T-0029, case grisée).
- Tests : `test/ui_cases.test.mjs`.
