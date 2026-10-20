# T-0046 — Tests d'interface : attendre une condition plutôt qu'un délai fixe

- **Statut :** TODO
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
(à compléter)
