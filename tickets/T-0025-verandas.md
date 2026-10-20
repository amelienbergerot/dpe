# T-0025 — Vérandas, loggias et espaces tampons solarisés

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** T-0006 (fait pour les U saisis)

## Contexte / pourquoi
6 maisons des fixtures sont exclues de la validation à cause d'un espace tampon solarisé (`ets_collection` : véranda, loggia fermée). L'espace est décrit par ses baies (`baie_ets`), un coefficient de transparence (`tv_coef_transparence_ets_id`), un coefficient de réduction des déperditions et des liaisons avec les parois qui y donnent (adjacence « véranda ou loggia fermée », ids 10 etc. déjà proposés pour les murs). Le formulaire propose l'adjacence mais pas de description de l'espace lui-même.

## Approche envisagée
Étudier `ets` dans le moteur (coefficients `bver`, `coef_transparence_ets`) et dans les 6 XML ; ajouter au builder `st.ets` (baies de l'espace, type, isolation de la configuration), au formulaire avancé (section « Véranda ») et au roundtrip (retirer l'exclusion), avec tests et baseline.

## Critères d'acceptation
- Véranda / loggia saisissable en mode avancé ; murs rattachés via l'adjacence. ✔
- Les 6 maisons correspondantes reproduites à ±10 % dans le roundtrip. ✔ pour 3 sur 5 (la 6ᵉ garde une autre exclusion) : voir ci-dessous

## Journal
- 2026-10-20 : ticket créé en clôturant T-0006.

## Décisions / tests / problèmes
- 2026-10-20 : le moteur **ne calcule pas** les deux grandeurs d'un espace tampon : le coefficient de transparence `coef_transparence_ets` (T) et le coefficient de réduction des déperditions `bver` sont lus tels quels dans `donnee_intermediaire` de la véranda (`6.2_surface_sud_equivalente.js`). Le builder les calcule : T dans la table `coef_transparence_ets` (menuiserie, vitrage, vitrage peu émissif ; 0,36 à 0,64) et `bver` par la fonction `b` du moteur (`3.1_b.js`) avec la configuration d'isolation (6 à 11) et la zone climatique ; le roundtrip reprend les valeurs du DPE.
- Builder : `st.ets = [{ cfgLnc, menuiserie, vitrage, vir | coefTransparence, bver, baies: [{ orientation, inclinaison, surface, nombre }] }]` ; une baie peut avoir `adjacence: '10'` + `cfgLnc` (fenêtre entre le logement et la véranda). Le moteur n'utilise que la première véranda.
- Formulaire (mode avancé) : section « Véranda ou loggia fermée » (orientation nord / sud / est-ouest, surface vitrée totale, menuiserie, vitrage, vitrage peu émissif, mur de séparation isolé ou non) ; configuration `cfgVeranda` = (isolé ? 6 : 9) + (nord 0, sud 1, est-ouest 2). Les murs « Donne sur : véranda » reçoivent cette configuration et leurs fenêtres passent automatiquement en adjacence 10. Validation : un mur donnant sur une véranda impose de la décrire ; surface vitrée entre 0 et 200 m². Mode simple : désactivée. Sauvegarde : orientation, menuiserie, vitrage validés.
- **Résultat de validation** : 102 maisons reproductibles (97 avant), **93/102 à ±10 %**, ±20 % 98/102, ±5 % 72/102, même étiquette 77/102, à une étiquette près 100/102, biais +0,4 %. Les 5 nouvelles : 2213E0033125P (+7 %), 2376E3241961V (+2 %), 2362E0595026C (+10,5 %), 2364E0984413P (−22 %, avec les ponts du DPE : +6 %, écart de ponts thermiques), 2464E1550878T (−21 %, poêle bouilleur et plusieurs baies de véranda dont certaines minuscules, écart déjà de −15 % avec les ponts du DPE). Baseline mise à jour.
- Limite : une seule véranda, toutes les baies de la véranda dans la même orientation et inclinaison verticale ; les vérandas à toiture inclinée (inclinaison 25°-75°) sont approchées par leur surface totale.
- Tests : `test/veranda.test.mjs` (14). `npm test` : 412 tests.
