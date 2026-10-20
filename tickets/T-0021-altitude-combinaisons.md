# T-0021 — Altitude > 800 m impossible dans certaines zones : message clair et choix filtré

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** aucune (utile pour T-0008)

## Contexte / pourquoi
Découvert en préparant T-0008 (`scratch_debug/altitude_zones.mjs`) : le moteur ne sait pas calculer la classe d'altitude « > 800 m » pour les zones H1a, H2a et H2b (pas de ligne dans les tables 3CL). L'interface laisse choisir cette combinaison et affiche « Résultat non calculable : vérifiez la surface habitable et les générateurs de chauffage », message trompeur.

| Zone | < 400 m | 400-800 m | > 800 m |
|------|---------|-----------|---------|
| H1a, H2a, H2b | ok | ok | **erreur** |
| H1b, H1c, H2c, H2d, H3 | ok | ok | ok |

## Approche envisagée
Dans `src/form.mjs` : `altitudesPossibles(zone)` et validation `validate(S)` qui refuse la combinaison avec un message explicite (« Au-dessus de 800 m, la méthode 3CL ne prévoit pas la zone H2a : vérifiez le code postal ou l'altitude »). Dans l'UI : options d'altitude filtrées ou désactivées selon le code postal. Améliorer le message générique de `compute` (mentionner l'altitude parmi les causes). Vérifier le tableau par un test exhaustif zone × altitude.

## Critères d'acceptation
- Test exhaustif zone × altitude : `altitudesPossibles` correspond exactement à ce que le moteur sait calculer. ✔ (8 zones × 3 altitudes)
- L'UI ne propose plus (ou refuse avec un message clair) une combinaison impossible. ✔
- Un import JSON avec une combinaison impossible est corrigé ou refusé proprement (`persist.mjs`). ✔ (altitude hors 1..3 ramenée à 1 ; combinaison impossible conservée et signalée par `validate`)

## Journal
- 2026-10-20 : ticket créé pendant la préparation de T-0008.

## Décisions / tests / problèmes
- 2026-10-20 : `altitudesPossibles(zone)` dans `src/zones.mjs` (zones 1, 4, 5 = H1a, H2a, H2b sans classe > 800 m). Cohérent avec le code du moteur : la classe « supérieur à 800m » n'a des seuils d'étiquette particuliers que pour H1b, H1c et H2d.
- `validate(S)` : message « Au-dessus de 800 m, la méthode 3CL ne prévoit pas la zone climatique H2a (code postal 35000) : vérifiez l'altitude ou le code postal. » ; message générique de `compute` complété (« altitude »).
- UI : liste d'altitudes filtrée selon le code postal, mention de la zone ; si le code postal change après le choix de « plus de 800 m », l'option reste affichée « (indisponible dans cette zone) » et l'erreur est claire (pas de correction silencieuse de la saisie).
- Les fourchettes (T-0009) ignorent déjà les combinaisons invalides via `validate`.
- Tests : `test/altitude.test.mjs` (8). Le test de fourchette qui utilisait cette combinaison utilise désormais une surface de 0 m² dans l'intervalle. `npm test` : 292 tests.
