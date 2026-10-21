# T-0065 — Auxiliaires de ventilation : le drapeau « post-2012 » suit le type de ventilation

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** piste 5 de la liste du 2026-10-21 (auxiliaires de ventilation souvent deux fois plus élevés que dans les DPE réels)
- **Dépendances :** T-0064

## Contexte / pourquoi
Sur les 364 maisons rejouables de l'observatoire ADEME, les auxiliaires de ventilation de l'outil étaient 34 % trop élevés au total (177 000 contre 132 000 kWh ep), alors que chauffage et ECS correspondaient.

## Critères d'acceptation
- Identifier la cause sur les DPE réels et la corriger sans dégrader la validation des 105 fixtures.
- Test unitaire du nouveau comportement.

## Journal
- 2026-10-21 : diagnostic (`scratch_debug/aux_ventilation.mjs`, `ventilation_post2012.mjs`), correction, rejeu.

## Décisions / tests / problèmes
- **Cause** : le builder posait `ventilation_post_2012 = 1` seulement si la maison datait de 2013 ou plus. Dans les DPE réels, le drapeau suit le **type d'installation** (« vmc sf auto réglable après 2012 » : 65 cas sur 71 à 1 dans des maisons d'avant 2013 ; « à partir de 2013 » : 7/7). Une VMC récente dans une maison ancienne (remplacement) était donc calculée avec la consommation d'une VMC ancienne (rapport médian 1,86 à 3,33 sur les types 6, 9, 18, 24, 33).
- **Correction** : `ventilation_post_2012` = 1 quand le libellé du type contient « après 2012 » ou « à partir de 2013 » (`src/builder.mjs`, lu dans les enums du moteur).
- **Effet mesuré** (402 XML, 364 rejouables, EP ±10 %) : variante B 329 -> 343, variante D 317 -> 324, variante C 294 -> 298 ; ±5 % B 267 -> 294. Les 105 fixtures Open3CL restent conformes à la baseline.
- Test : `test/builder.test.mjs` (drapeau selon le type, VMC récente en maison ancienne, VMC ancienne en maison récente).
- Un test Chrome (CSP) a échoué une fois sous charge pendant la suite complète puis réussi seul et en relance : à surveiller (temps de démarrage de Chrome).
