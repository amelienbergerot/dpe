# T-0040 — En-tête HTML : doctype, langue, charset, viewport

- **Statut :** DONE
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
- `app/app.html` devient un vrai document : `<!doctype html>`, `<html lang="fr">`, `<meta charset="utf-8">` (dans les 1024 premiers octets), `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<head>` / `<body>` ; la méta `claude:viewport-fit-sides` (propre à un environnement d'artifact) est retirée.
- Vérifié dans Chrome (capture 390 px) : une colonne et barre de résultat fixe en bas. Attention : Chrome headless impose une largeur de fenêtre minimale, ce n'est pas un test sur un vrai téléphone : T-0001 reste ouvert.
- Tests : `test/entete_html.test.mjs` (mode standard, langue, charset, viewport unique, fermeture du document).
