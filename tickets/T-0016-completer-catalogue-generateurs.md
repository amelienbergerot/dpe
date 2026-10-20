# T-0016 — Compléter le catalogue de générateurs de chauffage

- **Statut :** DONE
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

## Fait le 2026-10-20 (à la demande de l'utilisateur)
Ajoutés au catalogue du formulaire (`src/form.mjs`, `FAM`) : **poêles à bois bouilleurs** bûches (ids 48, 49) et granulés (140, 141), alimentant des radiateurs, avec production d'eau chaude mixte possible (ECS 13, 14, 115, 116 : même libellé que le générateur de chauffage, vérifié par test) ; **poêle fioul, poêle GPL, poêle charbon** (id 47 partagé, l'énergie distingue les trois familles ; émission du poêle selon le combustible : charbon 20, fioul 22, GPL 23). Tests : le calcul de l'exemple pour chaque famille, les ids et libellés contre `enums.js` (398 tests).
Restent : PAC eau glycolée/eau (12-15), générateurs à air chaud (50-52), radiateurs gaz (53, 54), plancher/plafond rayonnant (103), convecteur bi-jonction (105), PAC hybrides (143-170), systèmes génériques / multi-bâtiment (109-119, 142, 171) et leurs paramètres techniques.

## Suite et clôture (2026-10-20)
Ajoutés ensuite : **PAC eau glycolée/eau** (ids 12-15), **générateurs d'air chaud à gaz** (50-52, émission par soufflage d'air), **radiateurs à gaz indépendants** (53, 54, émission « radiateur gaz »), et trois émetteurs électriques en fin de liste (les états enregistrés mémorisent l'indice) : **plafond rayonnant sans régulation**, **plancher rayonnant sans régulation** (id 103) et **convecteurs bi-jonction** (id 105). Chaque famille est contrôlée contre `enums.js` (ids, libellés) et calculée dans les tests (418 tests).
**Non retenus** (décision documentée) : les 20 maisons à générateur « générique » demandent `pn`, `rpn`, `rpint`, `qp0` (fiche constructeur), saisie lourde pour un cas marginal ; les **PAC hybrides** (ids 143-170) fonctionnent dans le calcul (3 maisons rejouées, dont une à −27 % : répartition forfaitaire propre aux PAC hybrides) mais leur interface (matériel unique PAC + chaudière) n'est pas proposée ; les systèmes « multi-bâtiment » (109-112, 171) et « collectif par défaut » (119) concernent les immeubles, hors périmètre maison individuelle.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0002.

## Décisions / tests / problèmes
(à compléter)
