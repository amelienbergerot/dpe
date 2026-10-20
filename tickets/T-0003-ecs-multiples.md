# T-0003 — Gérer les ECS multiples

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0002

## Contexte / pourquoi
Cas exclus de la validation (130 maisons, 50 reproductibles) : plusieurs installations ECS.

## Critères d'acceptation
- Formulaire et `builder.mjs` acceptent plusieurs installations ECS. ✔ (mode avancé, jusqu'à 3 productions)
- Les maisons à ECS multiples du roundtrip sont reproduites à ±10 % d'EP. ✔ (56/56)

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- 2026-10-20 : `buildDpe` accepte `st.ecs` objet (une installation, comportement inchangé) ou liste (une installation par élément, `surface` desservie propre à chacune, reste de la surface habitable pour celle sans surface) ; seule la première peut être mixte avec le chauffage. Une installation par partie de la maison est le cas des DPE réels (deux ballons de 61 m² chacun, etc.).
- Formulaire : `S.ecsExtra` (0 à 2 productions supplémentaires : famille, modèle, volume, surface desservie, pièces éloignées, ballon hors volume chauffé), cartes « Production d'eau chaude 2/3 » en mode avancé avec ajout / suppression ; la première production dessert le reste du logement. Mode simple : une seule production (`applySimple` vide `ecsExtra`, le retour au mode simple le prévient déjà). Validation : surface desservie obligatoire, total strictement inférieur à la surface habitable. Sauvegarde : liste bornée à 2, familles invalides corrigées, anciens fichiers sans `ecsExtra` lus comme liste vide.
- Roundtrip : les installations d'eau chaude simples (un générateur, configuration 1) sont toutes reprises, la mixte en premier ; les configurations à plusieurs générateurs en série / cascade (`cfg_ecs_complexe`, 6 maisons) restent exclues.
- **Résultat de validation** : 56 maisons reproductibles (50 avant, 51 avec le photovoltaïque), **56/56 à ±10 %**, ±5 % 47/56, même étiquette 45/56, à une étiquette près 54/56, biais −0,2 %. Baseline mise à jour.
- Le moteur compte les pertes de stockage par ballon : deux ballons de 200 L pour deux moitiés de logement consomment 36 % d'énergie primaire d'eau chaude de plus qu'un seul ballon (test).
- Tests : `test/ecs_multiple.test.mjs` (13). `npm test` : 336 tests.
