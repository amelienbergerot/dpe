# T-0055 — Test de contrat sur les champs du moteur lus par `summarize`

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation Dep-3
- **Dépendances :** aucune

## Contexte / pourquoi
`compute.mjs` dépend de modules et de champs de sortie internes du moteur : une mise à jour peut les déplacer sans alerte claire.

## Critères d'acceptation
- Un test liste les champs lus et échoue avec un message explicite s'ils manquent.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- `test/contrat_moteur.test.mjs` : version exacte du moteur épinglée et installée ; modules internes importables ; **champs lus par `summarize` relevés automatiquement dans le source de `compute.mjs`** (`ep.*`, `ef.*`, `ges.*`) et vérifiés dans la sortie du moteur sur deux logements ; sorties structurelles (déperditions, confort, qualité d'isolation, météo, enveloppe, champs b / U / références des parois et des ponts) ; tables des seuils de classes. Message d'échec : « le moteur X ne fournit plus sortie.ep_conso.champ : adapter src/compute.mjs ». Vérifié en renommant un champ lu : le test échoue.
