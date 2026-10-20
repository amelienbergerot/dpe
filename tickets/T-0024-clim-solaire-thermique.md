# T-0024 — Climatisation (solaire thermique écarté : 2 % des maisons)

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** T-0005 (fait pour le photovoltaïque)

## Contexte / pourquoi
Reste de l'ancien T-0005 : la climatisation (10 maisons exclues de la validation XML) et le solaire thermique (`type_installation_solaire` dans l'open data ADEME) ne sont pas gérés. La climatisation ajoute un poste de consommation de refroidissement (`climatisation_collection`, `10_clim.js`) ; le solaire thermique réduit les besoins d'eau chaude.

## Approche envisagée
Étudier les entrées attendues par `10_clim.js` et par la production ECS solaire du moteur à partir des XML des fixtures, ajouter `st.clim` / `st.solaire` au builder, au formulaire (mode avancé, éventuellement « Préciser »), au roundtrip (retirer l'exclusion « clim »), avec tests et baseline.

## Critères d'acceptation
- Climatisation saisissable ; maisons correspondantes reproduites à ±10 % dans le roundtrip. ✔ (6 des 8 nouvelles à ±10 %, les 2 autres : anomalie du DPE de référence) — solaire thermique écarté, voir ci-dessous
- Tests unitaires et interface ; baseline mise à jour. ✔

## Journal
- 2026-10-20 : ticket créé en clôturant T-0005 (photovoltaïque).

## Décisions / tests / problèmes
- 2026-10-20 : climatisation implémentée. Builder : `st.clim = [{ generateur (enum_type_generateur_fr_id), periode (1 avant 2008, 2 de 2008 à 2014, 3 depuis 2015), surface refroidie, energie }]` -> `climatisation_collection` (valeurs forfaitaires, EER selon la zone et la période). Formulaire : `S.clim = { on, type ('airair' | 'aireau'), periode (1-3, ou 1-4 pour l'air/eau), surface }` -> identifiants moteur 1-3 (PAC air/air) ou 4-7 (PAC air/eau) via `climGenerateur` ; surface vide = tout le logement ; section « Climatisation » en mode avancé, case dans « Préciser » en mode simple ; sauvegarde validée. La consommation de refroidissement est proportionnelle à la surface refroidie et décroît avec l'âge de l'installation (tests).
- Roundtrip : climatisations forfaitaires de type PAC (ids 1 à 7) rejouées ; méthodes de saisie ≠ forfaitaire ou autres systèmes (`clim_complexe`) restent exclus.
- **Résultat de validation** : 97 maisons reproductibles (89 avant), **91/97 à ±10 %**, ±20 % 95/97, ±5 % 70/97, même étiquette 73/97, à une étiquette près 95/97, biais +0,4 %. Sur les 8 nouvelles maisons, 6 sont à ±10 % ; **2264E0573852T (−16 %) et 2287E0429850C (−16 %)** viennent d'une anomalie du DPE de référence : son `apport_interne_fr` vaut 3,4 × 10⁶ et 1,8 × 10⁷ (contre ≈ 10⁴ pour notre calcul), ce qui multiplie le besoin de froid par 25 à 30 (consommation de froid 950 et 1 524 kWh contre 33 et 114). Le moteur, qui calcule proprement ces apports, ne peut pas retrouver ces valeurs. Baseline mise à jour.
- **Solaire thermique écarté** : seulement 39 maisons sur 1 994 (2 %) de l'échantillon ADEME ont une installation solaire (ECS solaire seule 33, chauffage + ECS solaire 6) et aucune des maisons reproduites ne l'utilise : gain trop faible pour la complexité (production solaire, appoint, configurations de chauffage 2 et 7). À reprendre si des utilisateurs en font la demande.
- Tests : `test/clim.test.mjs` (10). `npm test` : 386 tests.
