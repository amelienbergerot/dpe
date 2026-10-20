# T-0002 — Vérifier FAM/ECS_FAM contre enums.js du moteur

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** aucune

## Contexte / pourquoi
Les familles de générateurs de `app/app.html` (const FAM, ECS_FAM) mappent des plages d'ids d'énumération ; non revérifié contre `enums.js` du moteur Open3CL.

## Critères d'acceptation
- Chaque plage d'ids de FAM/ECS_FAM correspond à une entrée valide de `enums.js`. ✔
- Script de contrôle automatisé (échoue si un id est inconnu). ✔ (`test/catalogues.test.mjs`, 37 tests, dans `npm test`)
- `validate_maisons.mjs` sans régression (EP ±10 % : 46/50). ✔ aucun changement de code moteur/builder ; non rejoué faute des fixtures Open3CL dans ce dépôt (voir T-0013).

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- 2026-10-20 : aucune erreur trouvée. Tous les ids de `FAM`, `JOULE`, `EAU_EM`, `APPOINT_IDS`, `ECS_FAM` existent dans `enums.js` (moteur 1.7.0), leur libellé correspond à la famille, l'énergie et le stockage sont cohérents, et l'ECS mixte (`id + off`, ou table explicite) désigne bien la même chaudière.
- Aucun id partagé entre familles de chauffage.
- Ids du moteur **non proposés** par l'UI (candidats de T-0016) : PAC eau glycolée/eau (12-15), poêles à bouilleur bûches/granulés (48, 49, 140, 141), générateurs à air chaud (50-52), radiateurs gaz (53, 54), poêle fioul/gpl/charbon (47), plancher/plafond rayonnant (103), convecteur bi-jonction (105), PAC hybrides (143-170), systèmes « multi bâtiment » / « autre système » / collectif par défaut (109-119, 171), réseau non répertorié (142).
