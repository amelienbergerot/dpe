# T-0041 — Suppression d'un plancher : décaler les rattachements des murs

- **Statut :** DONE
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
- Défaut : `del-pb` / `del-ph` remettaient à 0 seulement les rattachements hors liste, sans décaler les suivants (un mur rattaché au plancher 2 se retrouvait rattaché au plancher 1 après la suppression du plancher 0, non : il restait à 2 puis tombait à 0 ; dans tous les cas pas de décalage).
- Correctif dans `src/actions.mjs` (`apresSuppression`), même règle que pour les murs : l'élément supprimé retombe sur le premier, les suivants reculent d'un rang. Test dédié et suite aléatoire (références toujours dans les listes). Ticket livré avec T-0054 (même commit).
