# T-0037 — Tests indépendants de l'horloge et date injectable

- **Statut :** DONE
- **Priorité :** P0
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-03 (T-1, C-1 / OBS-026)
- **Dépendances :** aucune

## Contexte / pourquoi
Les tests du panneau réglementaire exigent « 2026 en vigueur / 2027 à venir » avec l'horloge réelle : échec garanti à partir du 01/01/2027, ce qui bloque aussi `npm run deploy`.

## Critères d'acceptation
- Un module d'horloge unique (date locale, remplaçable).
- Tests à dates figées : veille / jour / lendemain de chaque jalon.
- Aucun test ne dépend du jour d'exécution (vérifié en simulant 2027).

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- `src/horloge.mjs` : `dateLocale()` (date LOCALE, plus UTC), remplaçable par `globalThis.__DPE_DATE__` / `window.__DPE_DATE__`. Utilisé par le builder (date du DPE envoyée au moteur), l'export (nom du fichier) et l'interface.
- Tous les tests d'interface fixent `__DPE_DATE__ = '2026-10-20'` ; le panneau réglementaire se teste à des dates choisies. `compute` sans date ne lit jamais l'horloge.
- Tests : `test/jalons_dates.test.mjs` (veille / jour / lendemain des jalons 2026 et 2027, 00 h 30 le 1er janvier, interface au 31/12/2026 et au 01/01/2027). Rapport par commit commun avec T-0038 (le code est le même).
