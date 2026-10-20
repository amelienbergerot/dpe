# T-0005 — Production d'électricité photovoltaïque (climatisation et solaire thermique : T-0024)

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** aucune

## Contexte / pourquoi
Cas exclus de la validation : climatisation, photovoltaïque, solaire thermique.

## Critères d'acceptation
- Champs UI + builder pour le photovoltaïque. ✔ (climatisation et solaire thermique reportés : T-0024)
- Cas correspondants du roundtrip reproduits à ±10 %. ✔ (1 maison de plus reproductible, 51/51 à ±10 %)

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- 2026-10-20 : photovoltaïque implémenté. `buildDpe` accepte `st.pv = [{ modules | surface, orientation (1 est … 5 ouest), inclinaison (1 ≤ 15° … 4 > 75°) }]` (plusieurs pans possibles) et écrit `logement.production_elec_enr` ; `summarize` expose `pv: { productionKwh, autoconsommeKwh }`. Formulaire : `S.pv = { on, modules, orientation, inclinaison }` (un seul pan, nombre de panneaux de 1,6 m² ≈ 0,3 kWc), section « Électricité photovoltaïque » en mode avancé, case dans « Préciser » en mode simple, ligne « Production photovoltaïque estimée » sous le résultat. Sauvegarde : champs validés (orientation 1-5, inclinaison 1-4, panneaux numérique).
- Effet limité par construction : la méthode 3CL ne retire de l'énergie primaire que l'électricité produite **et** autoconsommée par les 5 usages réglementaires (le taux d'autoproduction en répartit 45 % vers « autres usages », exclus de l'étiquette) : pour 12 panneaux (≈ 4 900 kWh/an produits), −4 kWh/m²/an sur le logement tout électrique de l'exemple, 0 sur un logement au gaz.
- Contrôle sur les 21 DPE à photovoltaïque des fixtures (scratch_debug/xml_pv2.mjs) : la structure produite par notre builder donne **exactement** la même production que le moteur appliqué à la structure d'origine du XML (21/21). Le moteur lui-même ne retrouve la production inscrite dans le DPE que pour 3 de ces 21 DPE (formules de l'époque ou saisies différentes) : écart indépendant du formulaire, donc pas de validation chiffrée de l'EP sur ce point.
- Roundtrip : la raison d'exclusion « enr » est retirée (sauf plusieurs installations) ; 51 maisons reproductibles, EP à ±10 % 51/51, même classe 40/51. Baseline mise à jour.
- Tests : `test/pv.test.mjs` (14).
