# T-0038 — Étiquette principale selon le coefficient en vigueur à la date du jour

- **Statut :** DONE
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
- **Décision (question Q1 de l'audit)** : l'étiquette principale, l'énergie primaire, la répartition par usage et la fourchette suivent le coefficient en vigueur à la **date du jour** (`compute(st, {date})`) ; pas de choix de date par l'utilisateur. Le panneau « Évolutions réglementaires » garde les trois périodes pour comparer. La mention « coef. électricité 1,9 / 1,7 » est affichée sous l'étiquette.
- `summarize(dpe, date)` : sans date, coefficient du moteur (1,9) ; avec date, `jalonA(date)` choisit 2,3 / 1,9 / 1,7 ; la répartition par usage est rééchelonnée (part d'électricité déduite de EP/EF) et sa somme reste celle du total à 2 % près (testé).
- Nouveaux champs `kwhEpM2_2026` / `classe2026` pour la période 2026 de la frise.
- Test d'interface : au 2027-01-01, l'étiquette, l'EP et le coefficient du titre sont identiques à la ligne « en vigueur » du panneau. Le seuil des classes est celui du moteur (inchangé en 2027).
