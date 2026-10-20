# T-0018 — Valider le mode simple sur les DPE ADEME open data

- **Statut :** IDEA
- **Priorité :** P2
- **Dépendances :** T-0008 (mode simple), T-0009 (fourchettes)

## Contexte / pourquoi
Le jeu open data ADEME (200 maisons dans `dpe_reels/ademe_opendata/`, extensible) n'a pas de géométrie détaillée : on ne peut pas rejouer ces DPE comme les XML. En revanche ses champs (surface, année, zone, qualités d'isolation, générateur de chauffage et d'ECS, énergie) correspondent à ce que demande le mode simple. On peut mesurer si le mode simple retrouve la bonne étiquette, et si la fourchette de T-0009 contient la valeur réelle.

## Approche envisagée
Convertir chaque ligne en état « mode simple » (qualité d'isolation → valeurs par défaut/incertitudes), calculer, comparer EP et étiquette à `conso_5_usages_par_m2_ep` / `etiquette_dpe`, taux de couverture des fourchettes. Rapport + baseline comme T-0013.

## Critères d'acceptation
- Taux de même étiquette / à une classe près / valeur réelle dans la fourchette, mesurés sur ≥ 200 DPE et consignés.
- Intégré à `npm run validate` (baseline).

## Journal
- 2026-10-20 : ticket créé en clôturant T-0013.

## Décisions / tests / problèmes
(à compléter)
