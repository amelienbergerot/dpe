# T-0024 — Climatisation et solaire thermique

- **Statut :** IDEA
- **Priorité :** P3
- **Dépendances :** T-0005 (fait pour le photovoltaïque)

## Contexte / pourquoi
Reste de l'ancien T-0005 : la climatisation (10 maisons exclues de la validation XML) et le solaire thermique (`type_installation_solaire` dans l'open data ADEME) ne sont pas gérés. La climatisation ajoute un poste de consommation de refroidissement (`climatisation_collection`, `10_clim.js`) ; le solaire thermique réduit les besoins d'eau chaude.

## Approche envisagée
Étudier les entrées attendues par `10_clim.js` et par la production ECS solaire du moteur à partir des XML des fixtures, ajouter `st.clim` / `st.solaire` au builder, au formulaire (mode avancé, éventuellement « Préciser »), au roundtrip (retirer l'exclusion « clim »), avec tests et baseline.

## Critères d'acceptation
- Climatisation et solaire thermique saisissables ; maisons correspondantes reproduites à ±10 % dans le roundtrip.
- Tests unitaires et interface ; baseline mise à jour.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0005 (photovoltaïque).

## Décisions / tests / problèmes
(à compléter)
