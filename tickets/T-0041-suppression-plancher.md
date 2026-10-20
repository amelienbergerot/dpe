# T-0041 — Suppression d'un plancher : décaler les rattachements des murs

- **Statut :** TODO
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-06 (R-c / OBS-011)
- **Dépendances :** aucune

## Contexte / pourquoi
Supprimer un plancher bas ou haut ne décale pas les indices de rattachement des murs (contrairement à la suppression d'un mur) : ponts thermiques rattachés au mauvais plancher.

## Critères d'acceptation
- Les rattachements `pb` / `ph` des murs restent cohérents après toute suppression.
- Logique extraite en fonction pure testée (T-0054).

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
