# T-0025 — Vérandas, loggias et espaces tampons solarisés

- **Statut :** IDEA
- **Priorité :** P3
- **Dépendances :** T-0006 (fait pour les U saisis)

## Contexte / pourquoi
6 maisons des fixtures sont exclues de la validation à cause d'un espace tampon solarisé (`ets_collection` : véranda, loggia fermée). L'espace est décrit par ses baies (`baie_ets`), un coefficient de transparence (`tv_coef_transparence_ets_id`), un coefficient de réduction des déperditions et des liaisons avec les parois qui y donnent (adjacence « véranda ou loggia fermée », ids 10 etc. déjà proposés pour les murs). Le formulaire propose l'adjacence mais pas de description de l'espace lui-même.

## Approche envisagée
Étudier `ets` dans le moteur (coefficients `bver`, `coef_transparence_ets`) et dans les 6 XML ; ajouter au builder `st.ets` (baies de l'espace, type, isolation de la configuration), au formulaire avancé (section « Véranda ») et au roundtrip (retirer l'exclusion), avec tests et baseline.

## Critères d'acceptation
- Véranda / loggia saisissable en mode avancé ; murs rattachés via l'adjacence.
- Les 6 maisons correspondantes reproduites à ±10 % dans le roundtrip.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0006.

## Décisions / tests / problèmes
(à compléter)
