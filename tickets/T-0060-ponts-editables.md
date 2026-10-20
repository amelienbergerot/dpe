# T-0060 — Ponts thermiques éditables

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** demande utilisateur du 2026-10-20 (« que manque-t-il à l'outil pour gagner du terrain ? »)
- **Dépendances :** aucune

## Contexte / pourquoi
Avec les ponts exacts du DPE d'origine, 85 maisons sur 102 sont à ±5 % contre 73 avec ceux que l'outil déduit de la géométrie : le formulaire ne permet pas de corriger la liste des ponts.

## Critères d'acceptation
- Section « Ponts thermiques » : liste modifiable (liaison, mur, longueur, valeur k), copiée depuis le calcul automatique puis éditée.
- Le moteur utilise cette liste à la place des ponts générés.
- Validation, sauvegarde, visionneuse, tests, effet mesuré.

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Section « Ponts thermiques »** (mode avancé) : par défaut, ponts déduits de la géométrie (comme avant) ; « Modifier la liste des ponts » copie la liste calculée (`pontsDepuisDpe`), puis chaque pont est modifiable (liaison, mur, élément de l'autre côté selon la liaison, longueur, k facultatif) ; ajout / suppression ; « Revenir aux ponts déduits » (avec confirmation) ; total en W/K en direct et k retenu affiché ; le mode simple redevient automatique. Les suppressions de murs, planchers, toitures, fenêtres et portes retirent les ponts attachés et décalent les indices.
- **Moteur** : la liste remplace les ponts générés ; k vide = valeur forfaitaire (le moteur la retrouve), k saisi = méthode de saisie 2 du moteur (valeur justifiée, `k_saisi`). Validation : liaison connue, mur existant, élément cohérent avec la liaison, longueur 0-500 m, k 0-2, au plus 80 ponts. Sauvegarde : liste normalisée, entrées invalides écartées, anciennes sauvegardes = ponts déduits.
- **Mesure (variante D)** : ponts réels du DPE (liaison, élément, longueur, k) saisis dans le formulaire : ±5 % **63 → 78**, ±10 % **89 → 96**, même étiquette 73 → 74, biais +2,1 → +1,2 %. Sans reprendre les k du DPE (valeurs forfaitaires), le résultat était pire que la déduction automatique (±10 % : 83/102) : le k compte autant que la longueur. `pontsDepuisDpe` retrouve les éléments par références (le mur peut être en première ou seconde position) ou, à défaut, par descriptions comme le moteur : 96 maisons sur 102 retrouvent la déperdition de ponts du DPE à 5 % près.
- Baseline (variante D comprise), seuils de régression, pied de page (±5 % et D) et README mis à jour. Tests : `test/ponts_editables.test.mjs` (11).
