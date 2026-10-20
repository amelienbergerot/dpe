# T-0026 — Installations de chauffage à plusieurs générateurs (salle de bain électrique, relève de PAC, cascade)

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0004, T-0007

## Contexte / pourquoi
22 maisons des fixtures étaient exclues de la validation en « configuration de chauffage complexe » : plusieurs générateurs par installation (appoint bois + chauffage électrique de salle de bain, chaudière en relève d'une pompe à chaleur, relève d'une chaudière bois…). Le builder ne gérait que le générateur principal et un appoint (configuration 3).

## Critères d'acceptation
- Builder : générateurs secondaires reliés à l'émetteur principal ou à leur propre émetteur, toute configuration du moteur. ✔
- Formulaire avancé : chauffage électrique de salle de bain et chaudière en relève d'une PAC. ✔
- Maisons correspondantes reproduites à ±10 % dans le roundtrip. ✔ (11 des 13 nouvelles maisons ; 85/89 au total)

## Journal
- 2026-10-20 : analyse des 22 cas (`scratch_debug/xml_cfgch.mjs`) : configuration 5 (appoint bois + salle de bain électrique, 3 générateurs / 3 émetteurs) 7 cas ; configuration 4 (poêle ou insert + salle de bain électrique) 3 ; configurations 6 et 8 (relève, 2 générateurs sur le même émetteur) 4 ; PAC hybrides (ids 147/149) 3 ; un générateur sur deux émetteurs 3 ; générateurs génériques ou vérandas 6.

## Décisions / tests / problèmes
- Builder : `c.secondaires = [{ lien: 'same' | 'new', generateur, energie, emission, regulation, intermittence, typeChauffage, temperature, reseauIsole, periodeEmetteur, surface, puissance, scop, carac }]` et `c.cfg` (configuration déclarée). Lien « same » : le générateur alimente l'émetteur principal (cascade, relève) ; « new » : nouvel émetteur avec son identifiant de lien (2, 3…). `c.appoint` est conservé (équivalent à un secondaire « new » en configuration 3).
- Roundtrip : toute installation de 1 à 3 générateurs dont chaque émetteur est rattaché à un générateur par son identifiant de lien (configurations 1, 3, 4, 5, 6, 8) est rejouée, avec les paramètres réels des émetteurs. Hors périmètre : un générateur alimentant deux émetteurs (3 cas), configurations 2, 7, 9, 10, 11.
- Formulaire (mode avancé uniquement) : case « Chauffage électrique dans la salle de bain (en plus) » (proposée avec un appoint bois ou un poêle / insert principal ; configuration 5 ou 4 ; appareil et surface) ; case « Chaudière en relève de la pompe à chaleur (hybride) » (PAC air/eau, eau/eau, géothermique ; chaudière gaz / fioul / propane ; configuration 8, ou 9 avec appoint bois). Mode simple : désactivés par `applySimple`. Sauvegarde : modèles et familles valides, anciens fichiers complétés.
- **Résultat de validation** : 89 maisons reproductibles (76 avant), **85/89 à ±10 %**, ±20 % 87/89, ±5 % 68/89, même étiquette 66/89, à une étiquette près 87/89, biais +0,4 %. Les 2 nouvelles hors ±10 % : 2542E0238063B (−18 %, configuration 5 avec plusieurs productions d'eau chaude) et 2595E0377407M (−27 %, PAC hybride ids 147/149 : le moteur applique une répartition forfaitaire propre aux PAC hybrides, non modélisée dans l'interface). Baseline mise à jour.
- Tests : `test/chauffage_complexe.test.mjs` (12). `npm test` : 376 tests.
