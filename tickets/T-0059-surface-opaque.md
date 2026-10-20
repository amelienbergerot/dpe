# T-0059 — Surface opaque d'un mur saisissable

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** demande utilisateur du 2026-10-20 (« que manque-t-il à l'outil pour gagner du terrain ? »)
- **Dépendances :** aucune

## Contexte / pourquoi
Constat de la validation : la surface opaque exacte des murs est la première source d'écart entre ce que le formulaire permet et ce que fait un diagnostiqueur (≈ 10 maisons sur 102 à ±10 %). Les murs réels sont irréguliers et les logiciels déclarent des surfaces nettes.

## Critères d'acceptation
- Champ facultatif « Surface opaque » par mur qui remplace « surface brute − ouvertures ».
- Validation, sauvegarde, information du mur, tests.
- Effet mesuré sur la validation (variante C).

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Constat** (`scratch_debug/surface_opaque_ecart.mjs`, `surface_opaque_cas.mjs`) : recalculer la surface opaque d'un mur (brut − ouvertures décrites) s'écarte de celle du DPE de 11 % en cumulé sur 621 murs ; les logiciels déclarent des surfaces nettes (parfois égales à la surface « totale » alors que des fenêtres y sont rattachées). L'utilisateur qui connaît la surface nette ne pouvait pas la donner.
- **Champ** « Surface opaque (m²) » par mur, facultatif (`murs[i].opaque`) : remplace brut − ouvertures ; information du mur (« opaque 30,0 m² (saisie) ») ; validation (positive, au plus la surface brute) ; sauvegarde (anciennes sauvegardes acceptées) ; `toEngine` la transmet comme `surfaceOpaque`.
- **Mesure** : la variante C ne retire plus `surfaceOpaque` : ±5 % 47 → **63**, ±10 % 84 → **89**, ±20 % 98 → 99, même étiquette 76 → 73 (bruit : 3 maisons), à une étiquette près 100 → 101, biais −2,3 → +2,1 %. Hypothèse explicite : l'utilisateur relève la surface opaque ; sans elle, rien ne change (valeur par défaut vide). Baseline mise à jour.
- Tests : `test/surface_opaque.test.mjs` (défaut, saisie, sens de l'effet, validation, sauvegarde, interface).
