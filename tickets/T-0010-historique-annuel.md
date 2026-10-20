# T-0010 — Résultats par année de calcul : ce qui a changé dans la méthode

- **Statut :** IDEA
- **Priorité :** P2
- **Dépendances :** T-0012, T-0013

## Contexte / pourquoi
Pitch : afficher les résultats pour chaque année où les calculs ont changé (ex. coefficient élec 2,3 → 1,9 au 01/01/2026, versions de 3CL, seuils d'étiquette, arrêtés) afin de voir l'impact réglementaire sur la même maison.

## Approche envisagée
Table de paramètres réglementaires datés (coef énergie primaire par vecteur, seuils d'étiquette, version de méthode). `compute(state, {annee})` sélectionne les paramètres. Vérifier ce que `@open3cl/engine` permet de régler, sinon recalculer l'EP à partir des consommations finales. Citer la source de chaque paramètre.

## Critères d'acceptation
- Pour une maison donnée, tableau EP/étiquette par année réglementaire.
- Chaque paramètre daté cite sa source (texte réglementaire).
- Année courante ⇒ résultat identique à l'actuel.

## Questions ouvertes
- À CONFIRMER : « chaque année où les calculs ont changé » = changements réglementaires de la méthode DPE (hypothèse retenue) ? ou évolution de la maison (travaux) ?
- Jusqu'à quelle année remonter (3CL-DPE 2021 ?) ?

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
(à compléter)
