# T-0042 — Sauvegarde locale illisible : ne pas l'écraser en silence

- **Statut :** TODO
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-07 (R-d, O-2 / OBS-013)
- **Dépendances :** aucune

## Contexte / pourquoi
Une sauvegarde illisible (format futur, JSON tronqué) charge l'exemple, qui écrase la saisie au premier recalcul, sans message.

## Critères d'acceptation
- La sauvegarde illisible est conservée sous une clé de secours.
- Un avertissement indique la cause et propose l'export de la copie.
- Les `catch` silencieux distinguent « absent » et « illisible ».

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
