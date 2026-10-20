# T-0058 — Ponts thermiques des murs donnant sur un local non chauffé

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** question utilisateur (export `dpe-maison-2026-10-20(2).json`) : « pourquoi pas de pont thermique entre la dalle sur cave et le pignon est ? »
- **Dépendances :** T-0017

## Contexte / pourquoi
Le pignon est de cet export donne sur « autre local non chauffé » (adjacence 7). Le builder ne générait des ponts que pour les murs d'adjacence « extérieur » (1) : ni plancher bas / mur, ni menuiseries pour les autres murs.

## Critères d'acceptation
- Mesure sur les DPE réels de ce que font les logiciels pour les murs non extérieurs.
- Règle alignée si les données le justifient, effet mesuré sur la validation, tests.

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Pourquoi** (réponse à la question) : le pignon est de l'export donne sur « autre local non chauffé » ; le builder réservait les ponts thermiques aux murs d'adjacence « extérieur » et ignorait tous les autres, sauf que la règle était trop large.
- **Mesure sur les 299 DPE de test** (`scratch_debug/ponts_par_adjacence.mjs`) : les murs donnant sur un local non chauffé ont presque autant de ponts que les murs extérieurs (garage 57 %, cellier 83 %, bâtiment non résidentiel 89 %, sous-sol, véranda 69 %, autres dépendances 62 %, extérieur 67 %), principalement liaison plancher bas / mur et menuiseries, **à pleine valeur** (pourcentage 1) ; seuls les murs contre un logement chauffé voisin (adjacence 22) en ont peu (23 %).
- **Règle** : `murExt` devient « tout mur sauf adjacence 22 » ; mêmes conditions que pour un mur extérieur (plancher lourd ou sur terre-plein / vide sanitaire, plafond lourd, plancher intermédiaire, refends, menuiseries). Variantes essayées et écartées : plancher bas seul, menuiseries seules (résultats intermédiaires, dans le bruit).
- **Effet sur la validation** (102 maisons) : variante C (entrées du formulaire) ±10 % **80 → 84**, même étiquette 74 → 76, biais −3,1 → −2,3 % ; variante A 92 → 90, même étiquette 76 → 74, biais +0,4 → +1,3 % (une maison passe de +10 % à +18 %). Baseline mise à jour, résultats dans `validation/README.md`.
- **Cas de l'utilisateur** : le pignon est a maintenant ses ponts (plancher bas / mur 2,5 W/K, fenêtre est 2,5 W/K) ; ponts 10,5 → 15,5 W/K, EP 223 → 230 kWh/m²/an (classe D inchangée).
- Tests : `test/builder.test.mjs` (adjacence 22 : aucun ; adjacences 2, 4, 6, 7, 8, 9, 21 : liaison plancher bas / mur présente ; mêmes liaisons que pour un mur extérieur). `tools/indexer_scratch.mjs` génère l'index de `scratch_debug/`.
