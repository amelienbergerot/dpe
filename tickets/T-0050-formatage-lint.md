# T-0050 — Prettier et ESLint (commit isolé)

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-15 (Q-1)
- **Dépendances :** aucune

## Contexte / pourquoi
Style compressé dans `form.mjs`, `roundtrip_lib.mjs` et l'interface.

## Critères d'acceptation
- Prettier et ESLint (no-unused-vars, no-empty) configurés.
- Reformatage dans un commit sans changement fonctionnel, tests et validation identiques.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- **ESLint** (`eslint.config.mjs`, règles recommandées + `no-unused-vars` + `no-empty`) : 11 problèmes trouvés dans le code existant, tous corrigés (variables et fonctions inutilisées, paramètre mort, échappements inutiles, espaces insécables irréguliers dans des expressions régulières) — commit `cdf401c`.
- **Prettier** (`.prettierrc.json` : 160 colonnes, guillemets simples, sans virgule finale) appliqué à `src/`, `test/`, `tools/`, `validation/` et aux scripts de la racine dans un commit **sans changement fonctionnel** : 547 tests identiques, `npm run validate` conforme à l'identique, fichier construit équivalent. `npm run check` = lint + format:check.
- **Non reformaté** : `app/app.html` (JavaScript et CSS en ligne : un reformatage mélangerait HTML, CSS et JS dans un seul diff et les chaînes en gabarits y sont nombreuses ; à envisager quand l'interface sera découpée) et `scratch_debug/` (jetable). Le style compressé de `form.mjs` (catalogues d'ids) est désormais développé.
