# T-0038 — Étiquette principale selon le coefficient en vigueur à la date du jour

- **Statut :** TODO
- **Priorité :** P0
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-02 (F-2, R-g / OBS-002, OBS-015, OBS-021, Q1)
- **Dépendances :** aucune

## Contexte / pourquoi
Le titre « ÉTIQUETTE DPE ESTIMÉE » utilise toujours le coefficient 1,9 ; à partir du 01/01/2027 il contredit le panneau réglementaire (maison tout électrique : D à 1,9, C à 1,7). La date est lue en UTC à trois endroits.

## Critères d'acceptation
- L'étiquette principale suit le jalon en vigueur (`jalonA(date du jour)`), avec mention du coefficient.
- Date locale centralisée (T-0037).
- Tests à dates figées avant / après le 01/01/2027.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
