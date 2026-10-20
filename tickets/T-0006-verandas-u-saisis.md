# T-0006 — U saisis directement (portes, murs, planchers, toiture) — vérandas : T-0025

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** aucune

## Contexte / pourquoi
Cas exclus : vérandas (espaces tampons solarisés) et coefficients U saisis directement.

## Critères d'acceptation
- Vérandas modélisées dans le builder. ✘ reporté au ticket T-0025 (espaces tampons solarisés : modèle bien plus complexe)
- Saisie directe de U pour parois/baies. ✔ (portes, murs, planchers bas, toiture ; U0 des murs dans le builder et le roundtrip ; les baies n'avaient aucun cas dans les fixtures)
- Cas correspondants du roundtrip reproduits à ±10 %. ✔ (66/66)

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- 2026-10-20 : « U porte saisi » = coefficient de transmission thermique U (W/m²·K) de la porte inscrit directement par le diagnostiqueur à partir d'un document justificatif (fiche du fabricant, étude), au lieu de la valeur forfaitaire de la table selon le type de porte (3,5 W/m²·K pour une porte pleine en bois, par exemple). Le moteur le lit dans `uporte_saisi` (méthode 2 « valeur justifiée » ou 3 « étude RT2012/RE2020 »).
- Builder : porte `u` -> méthode 2 + `uporte_saisi` ; paroi `isolation: { methode: 'u', u }` -> méthode 9 + `umur_saisi` / `upb_saisi` / `uph_saisi` (et U0 « non saisi car U saisi » pour les murs) ; mur `u0` -> méthode 3 + `umur0_saisi`. Validation du roundtrip : U0 avec surisolation par l'extérieur (méthode 4, `umur_iti` nécessaire) reste exclu.
- Formulaire (mode avancé) : mode d'isolation « U connu (document justificatif, étude thermique) » pour murs, planchers bas et toiture, avec le champ U ; champ « U de la porte » facultatif (vide = valeur selon le type). Validation : U entre 0 et 6 W/m²·K. Mode simple : inchangé (portes avec U vide). U0 du mur : pas d'interface (1 cas sur 130).
- Sauvegarde : mode `u` accepté ; `iso.u` (défaut 0,5) et `portes[].u` (défaut vide) complétés pour les anciens fichiers.
- **Résultat de validation** : 66 maisons reproductibles (56 avant), **66/66 à ±10 %**, ±5 % 53/66, même étiquette 51/66, à une étiquette près 64/66, biais +0,4 %. Baseline mise à jour.
- Tests : `test/u_saisi.test.mjs` (14). `npm test` : 350 tests.
