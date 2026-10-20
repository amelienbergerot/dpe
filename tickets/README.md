# Système de tickets

Voir `cadre.txt` à la racine pour les règles. Résumé :

- Cycle : IDEA → TODO → IN_PROGRESS → TESTING → DONE (BLOCKED / CANCELLED possibles).
- Un fichier par ticket : `T-XXXX-slug.md` (statut, priorité, dépendances, contexte, critères d'acceptation, journal, décisions/tests/problèmes).
- Un commit par ticket, message préfixé `T-XXXX:`. Le ticket n'est DONE qu'une fois vérifié.
- `BACKLOG.md` est l'index : à mettre à jour à chaque changement de statut.
- Prochain identifiant libre : voir `BACKLOG.md`.
