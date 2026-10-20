# T-0016 — Compléter le catalogue de générateurs de chauffage et d'ECS

- **Statut :** IDEA
- **Priorité :** P3
- **Dépendances :** T-0002 (fait), T-0013 (mesurer l'intérêt sur DPE réels)

## Contexte / pourquoi
T-0002 a listé les ids du moteur que l'UI ne propose pas : PAC hybrides, PAC eau glycolée, poêles bouilleurs, générateurs à air chaud, radiateurs gaz, convecteur bi-jonction, plancher/plafond rayonnant (id 103), poêle fioul/gpl/charbon. Ils apparaissent dans de vrais DPE (cas « générateurs génériques » exclus de la validation, cf. T-0004).

## Approche envisagée
Mesurer d'abord la fréquence de ces générateurs dans les 200 DPE ADEME de `dpe_reels/` (champ `type_generateur_n1_installation_n1`), puis ajouter les familles les plus fréquentes dans `src/form.mjs` avec tests dans `test/catalogues.test.mjs`. Les PAC hybrides demandent deux générateurs (partie PAC + chaudière) : voir T-0004.

## Critères d'acceptation
- Fréquences mesurées et consignées dans ce ticket.
- Familles ajoutées : calcul valide (test par famille) et ids contrôlés contre `enums.js`.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0002.

## Décisions / tests / problèmes
(à compléter)
