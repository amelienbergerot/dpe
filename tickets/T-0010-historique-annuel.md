# T-0010 — Résultats par année de calcul : ce qui a changé dans la méthode

- **Statut :** DONE
- **Priorité :** P2 (réglementations à venir : voir T-0011)
- **Dépendances :** T-0012, T-0013

## Contexte / pourquoi
Pitch : afficher les résultats pour chaque année où les calculs ont changé (ex. coefficient élec 2,3 → 1,9 au 01/01/2026, versions de 3CL, seuils d'étiquette, arrêtés) afin de voir l'impact réglementaire sur la même maison.

## Approche envisagée
Table de paramètres réglementaires datés (coef énergie primaire par vecteur, seuils d'étiquette, version de méthode). `compute(state, {annee})` sélectionne les paramètres. Vérifier ce que `@open3cl/engine` permet de régler, sinon recalculer l'EP à partir des consommations finales. Citer la source de chaque paramètre.

## Critères d'acceptation
- Pour une maison donnée, tableau EP/étiquette par année réglementaire. ✔ (panneau « Évolutions réglementaires »)
- Chaque paramètre daté cite sa source (texte réglementaire). ✔ (`src/reglementation.mjs`, panneau)
- Année courante ⇒ résultat identique à l'actuel. ✔ (la ligne « en vigueur » reprend le résultat principal ; test)

## Questions ouvertes
- Jusqu'à quelle année remonter (3CL-DPE 2021 ?) ?

## Décision utilisateur (2026-10-20)
Confirmé : il s'agit des changements réglementaires de la méthode DPE (pas des travaux).

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
- 2026-10-20 : le moteur Open3CL 1.7.0 calcule déjà l'EP avec les trois coefficients (2,3 avant 2026 ; 1,9 depuis le 01/01/2026 ; 1,7 au 01/01/2027) et expose les étiquettes correspondantes : pas besoin de table de paramètres à surcharger. `src/reglementation.mjs` met ces résultats en regard des **jalons datés** (statut passé / en vigueur / à venir selon la date du jour) et de leurs sources.
- Ce qui a changé et ce qui n'a pas changé : seul le coefficient de conversion de l'électricité change (arrêté du 13 août 2025, JO du 26/08/2025, puis arrêté du 19 août 2026, JO du 26/08/2026, NOR VLOL2617030A d'après la presse spécialisée) ; les seuils des classes en kWh/m²/an et kgCO₂/m²/an sont inchangés. L'étiquette finale = la pire de l'énergie et du climat (le climat n'est pas affecté).
- Sources : le lien Légifrance de l'arrêté 2025 (JORFTEXT000052134589) est celui cité dans le code du moteur. Pour l'arrêté d'août 2026, seules des sources secondaires concordantes (presse spécialisée) ont été consultées, le texte Légifrance n'a pas été lu : **à vérifier**. Le moteur implémentant déjà 1,7 au 01/01/2027 va dans le même sens.
- Année de départ : 3CL-DPE 2021 avec coefficient historique 2,3 (« jusqu'au 31 décembre 2025 ») ; pas de jalon antérieur dans le moteur.
- Tests : `test/reglementation.test.mjs` (13) et `test/ui_reglementation.test.mjs` (4).
