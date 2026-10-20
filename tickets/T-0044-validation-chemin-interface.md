# T-0044 — Mesurer la précision par le chemin réel de l'interface

- **Statut :** TODO
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-08 (A-1, D-1, DT-1 / OBS-016, Q2)
- **Dépendances :** aucune

## Contexte / pourquoi
La validation passe par `dpeToState -> buildDpe`, avec ≥ 10 entrées que le formulaire ne sait pas produire (masques, dormant, retour d'isolation, U0, réseau isolé…) : les « 92/102 à ±10 % » ne mesurent pas l'interface.

## Critères d'acceptation
- Variante de validation limitée aux entrées que l'interface peut produire.
- Résultat publié à côté de l'existant, pied de page et README corrigés.
- Baseline et seuils de régression pour cette variante.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
