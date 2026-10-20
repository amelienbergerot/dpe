# T-0046 — Tests d'interface : attendre une condition plutôt qu'un délai fixe

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-11 (T-4 / OBS-018)
- **Dépendances :** aucune

## Contexte / pourquoi
34 appels `attendre(n)` (450-600 ms) dans les tests d'interface : instables sous charge.

## Critères d'acceptation
- Un helper qui attend la fin du recalcul.
- Plus de délai fixe dans les tests UI.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- L'interface publie `<html data-occupe="0|1">` (recalcul programmé ou fourchette en cours). `test/ui_helpers.mjs` : `JSDOM` (se déclare), `attendre()` (attend que toutes les pages ouvertes soient au repos, borne de 15 s avec erreur explicite), `dormir(ms)` pour les tests qui visent un instant précis (annulation de la fourchette).
- 22 fichiers de test migrés (86 appels `attendre(n)`) ; plus aucun délai fixe hors `dormir` explicite.
- Stabilité sous charge (question Q6) : trois exécutions simultanées des 71 tests d'interface, toutes vertes. Durée de `npm test` : 47 s -> 21 s.
