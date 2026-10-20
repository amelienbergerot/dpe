# T-0009 — Fourchettes et valeurs multiples sur les champs incertains

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** T-0008, T-0012

## Contexte / pourquoi
Pour les champs dont l'utilisateur doute (isolation, année de pose, type de vitrage, etc.), il doit pouvoir saisir une fourchette ou plusieurs valeurs candidates et obtenir une fourchette de résultats (EP, EGES, étiquettes, probabilité de chaque étiquette).

## Approche envisagée
Représenter un champ incertain par une liste de valeurs (énumérés) ou un intervalle (numériques, discrétisé). Exécuter `compute()` sur les combinaisons : produit cartésien si peu de combinaisons, sinon échantillonnage (Monte-Carlo/LHS, graine fixe). Agréger : min / médiane / max, répartition des étiquettes, contribution de chaque champ à la dispersion (cf. `ablate_fields.mjs`). Calcul dans un Worker côté navigateur ; mesurer d'abord le temps d'un `compute`.

## Critères d'acceptation
- Tout champ du formulaire (au moins en mode avancé) accepte valeur unique, liste ou intervalle. ✔ (bouton ≈ sur toutes les listes et tous les nombres, sauf code postal, noms, famille de chauffage)
- Résultat : fourchette + distribution d'étiquettes + champs les plus influents. ✔
- Valeur unique ⇒ résultat identique à l'actuel (non-régression). ✔ (une seule valeur = pas de fourchette ; résultat nominal inchangé)
- Test : fourchette contenant la valeur réelle sur les maisons du roundtrip dont un champ est masqué. ✔ (`validation/couverture.mjs`)
- Plafond de combinaisons et message clair au-delà. ✔ (300 combinaisons, échantillon stratifié reproductible, « échantillon de N » affiché)

## Questions ouvertes (tranchées par défaut, à revoir si besoin)
- Fourchettes indépendantes entre champs : oui (produit cartésien).
- Distribution uniforme : oui, valeurs candidates équiprobables (les probabilités d'étiquette en dépendent).

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
- 2026-10-20 : `src/uncertainty.mjs` (`valeursCandidates`, `specsActives`, `plan`, `evaluer`, `agreger`, `calculerFourchette`). Représentation : `S.incertitudes = { chemin: {valeurs:[...]} | {min,max,n} }`, chemin = champ de l'état du formulaire (ex. `simple.isoMurs`, `annee`, `murs.0.iso.epaisseur`). Produit cartésien jusqu'à 300 combinaisons, sinon échantillon stratifié (hypercube latin, graine fixe) avec marges équilibrées.
- Sorties : min / p10 / médiane / p90 / max de l'EP et du GES, probabilité de chaque étiquette finale (énergie, climat, la pire des deux), et part de variance de l'EP expliquée par chaque champ (rapport de corrélation) = « ce qui pèse le plus ».
- Temps : ≈ 9 ms par calcul, donc ≈ 2,7 s pour 300 combinaisons : calcul par lots de 10 sur le fil principal (cédant la main entre lots, annulable, avec progression) plutôt qu'un Web Worker (inutile à ce coût, plus simple à tester).
- Interface : bouton ≈ à côté de chaque libellé de liste ou de nombre ; liste -> cases à cocher des valeurs candidates ; nombre -> de / à / en N valeurs. Panneau « Fourchette » sous le résultat nominal, qui reste affiché. Fonctionne en mode simple et avancé ; les incertitudes sur des listes (murs, baies…) sont élaguées quand la liste change, et celles du détail à l'entrée en mode simple.
- Persistance : `incertitudes` dans le localStorage et l'export JSON ; import défensif (`nettoyerIncertitudes` : chemin sûr — pas de `__proto__`/`constructor` —, valeur simple existante, 12 valeurs, 30 champs au plus, jamais injecté en HTML sans échappement).
- **Couverture sur DPE réels** (`node validation/couverture.mjs`, 50 maisons, isolation des murs déclarée incertaine entre 4 valeurs) : la valeur réelle est dans la fourchette pour 29/50 (58 %) sans marge, **47/50 (94 %) avec la marge propre du modèle de ±5 %**, 50/50 avec ±10 %. Les « échecs » sans marge sont presque tous quelques points au-dessus du pire cas (mur non isolé), cohérents avec l'erreur du modèle ; d'où le message affiché sous la fourchette. Largeur médiane : 171 kWh/m²/an quand l'isolation des murs est totalement inconnue.
- Combinaisons non calculables (ex. altitude > 800 m en H2a, T-0021) : ignorées et comptées.
- Tests : `test/uncertainty.test.mjs` (23), `test/ui_fourchette.test.mjs` (9), 4 tests de persistance ; `npm test` : 267 tests, couverture lignes 100 %, branches 89 %.
