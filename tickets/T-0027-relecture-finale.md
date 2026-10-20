# T-0027 — Relecture finale du projet

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** tous les tickets fonctionnels précédents

## Contexte / pourquoi
Après la série de tickets fonctionnels, passe de relecture demandée par l'utilisateur (2026-10-20) : cohérence du code, de la documentation, de l'arborescence et de la sécurité de l'interface.

## Journal
- 2026-10-20 : relecture réalisée.

## Décisions / tests / problèmes
- **Code dupliqué supprimé** : `roundtrip.mjs` et `roundtrip_lib.mjs` étaient deux copies divergentes (j'avais corrigé les deux à l'identique). `roundtrip_lib.mjs` est maintenant l'unique bibliothèque (`dpeToState`, `run`, `arr`, `resoudreEnduit`), `roundtrip.mjs` ne contient plus que le rapport. Résultat de validation strictement identique (91/97).
- **Scripts obsolètes retirés** : `smoke_ui.mjs` (Playwright et chemins d'une autre machine, remplacé par les tests jsdom) et `test_synth.mjs` (remplacé par les tests). Les quatre contrôles du moteur seul (`validate_maisons`, `strip_check`, `ablate_fields`, `check_zones`) sont déplacés dans `tools/engine_checks/` ; `check_zones` rapporte 295/296 départements concordants (un seul DPE sur 296, en Ardèche (07), est classé H2d alors que la table départementale donne H2c : non résolu, à vérifier sur la table officielle par commune).
- **`dist/` n'est plus versionné** (bundle de 2,9 Mo réécrit à chaque commit) : `npm run build` le recrée, `npm test` et `npm run deploy` le reconstruisent. L'historique git garde les anciennes versions.
- **`package.json`** : nom, description, `private`, `engines` (Node ≥ 22.2 : `zlib.crc32`, `node:test`), scripts `build` / `deploy`, `main` erroné retiré.
- **Documentation** : `README.md` (usage, précision mesurée, déploiement, organisation) ; `CLAUDE.md` réécrit (commandes à jour, architecture complète, résultats, pièges, pistes) ; `validation/README.md` et tickets à jour.
- **Sécurité de l'interface** : revue des interpolations HTML de `app/app.html` : toute valeur saisie ou importée passe par `esc()` ou `textContent` ; les libellés non échappés viennent de catalogues statiques. L'import JSON est validé (clés connues, types, bornes) ; tests avec balises hostiles (`ui_persist`, `ui_fourchette`). Aucun appel réseau sauf les polices Google Fonts.
- **Vérifications** : `node --check` sur tous les modules, aucun export inutilisé dans `src/` (`scratch_debug/exports_inutilises.mjs`), aucun `console.*` hors `compute.mjs` (qui capture ceux du moteur), `npm test` 398 tests, `npm run validate` conforme, `npm run deploy` produit l'archive.
- **Corrigé dans mes propres affirmations** : le nombre de maisons au bois rejouées est 57 sur 97 (55 à ±10 %, biais +0,5 %, 52 de même étiquette), et non 41 comme annoncé par erreur dans une réponse.
- **Non fait** : interface mobile et thème sombre (T-0001, repoussés à la demande de l'utilisateur), vérandas (T-0025), vérification du texte Légifrance de l'arrêté du 19 août 2026.
