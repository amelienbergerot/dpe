# T-0055 — Test de contrat sur les champs du moteur lus par `summarize`

- **Statut :** TODO
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation Dep-3
- **Dépendances :** aucune

## Contexte / pourquoi
`compute.mjs` dépend de modules et de champs de sortie internes du moteur : une mise à jour peut les déplacer sans alerte claire.

## Critères d'acceptation
- Un test liste les champs lus et échoue avec un message explicite s'ils manquent.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
