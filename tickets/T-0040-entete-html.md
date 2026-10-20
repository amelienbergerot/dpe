# T-0040 — En-tête HTML : doctype, langue, charset, viewport

- **Statut :** TODO
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-04 (F-1 / OBS-001)
- **Dépendances :** aucune

## Contexte / pourquoi
La page n'a ni doctype, ni `lang`, ni charset, ni viewport : mode quirks, mise en page mobile inactive sur un vrai téléphone, encodage deviné.

## Critères d'acceptation
- doctype, `<html lang="fr">`, `meta charset`, `meta viewport` dans `dist/`.
- Test qui vérifie leur présence dans le fichier construit.
- Capture à largeur mobile dans Chrome.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
