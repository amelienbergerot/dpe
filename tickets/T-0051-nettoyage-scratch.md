# T-0051 — Nettoyer `scratch_debug/`

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-16 (M-3 / OBS-027)
- **Dépendances :** aucune

## Contexte / pourquoi
51 scripts versionnés, dont certains ne peuvent plus importer leurs modules.

## Critères d'acceptation
- Scripts cassés réparés ou retirés, index des scripts conservés.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- Vérification statique des imports relatifs des 55 scripts : 5 cassés (`dbg*.mjs`, chemins `./src/…` depuis le mauvais dossier), cités par aucun ticket : supprimés. Les scripts cités par les tickets existent tous et passent `node --check`.
- `scratch_debug/README.md` : index généré (rôle = première ligne de commentaire, tickets qui les citent), mode d'emploi, rappel de supprimer ce qui ne sert plus.
- `test/scratch_imports.test.mjs` : tout import relatif résout ; tout script est indexé.
