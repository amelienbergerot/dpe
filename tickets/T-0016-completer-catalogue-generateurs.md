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

## Complément (T-0004, 2026-10-20)
Les 20 maisons exclues pour « générateur générique » utilisent les ids 113-116 (autre système à combustion gaz / fioul / bois / autres énergies), 117-119 et 142 en chauffage, 78-84 et 119 en eau chaude (`autre système thermodynamique électrique` = 82 est le plus fréquent). Pour ces ids le moteur n'a pas de table : il faut saisir `pn`, `rpn`, `rpint`, `qp0` (et `temp_fonc_30/100` pour certains). À traiter avec un bloc « Caractéristiques du générateur (fiche technique) » en mode avancé uniquement.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0002.

## Décisions / tests / problèmes
(à compléter)
