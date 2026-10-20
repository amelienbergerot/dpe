# T-0021 — Altitude > 800 m impossible dans certaines zones : message clair et choix filtré

- **Statut :** TODO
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
- Test exhaustif zone × altitude : `altitudesPossibles` correspond exactement à ce que le moteur sait calculer.
- L'UI ne propose plus (ou refuse avec un message clair) une combinaison impossible.
- Un import JSON avec une combinaison impossible est corrigé ou refusé proprement (`persist.mjs`).

## Journal
- 2026-10-20 : ticket créé pendant la préparation de T-0008.

## Décisions / tests / problèmes
(à compléter)
