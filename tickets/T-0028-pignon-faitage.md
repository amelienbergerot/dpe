# T-0028 — Pignons : hauteur au faîtage

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** aucune

## Contexte / pourquoi
Question d'un utilisateur (2026-10-20) : « comment traiter une façade avec un pignon ? ». Le formulaire ne connaît que des murs rectangulaires (longueur × hauteur) : la solution actuelle est de saisir une hauteur moyenne calculée à la main. Un champ facultatif « hauteur au faîtage » doit faire ce calcul (surface du rectangle + triangle).

## Approche envisagée
Mode avancé uniquement : `faitage` sur chaque mur ; hauteur effective = hauteur + (faîtage − hauteur) / 2 quand le faîtage dépasse la hauteur du mur. Mode simple inchangé : mesuré sur 1 000+ DPE ADEME, les maisons à combles aménagés ont un biais médian de −1 % (déperdition de toiture ours/ADEME 1,0), donc ajouter le triangle du pignon n'y améliorerait rien.

## Critères d'acceptation
- Un mur avec faîtage a la surface brute rectangle + triangle ; sans faîtage, comportement inchangé. ✔
- Information de surface affichée dans l'interface ; validation de la saisie ; sauvegarde. ✔
- Tests unitaires et d'interface. ✔ (`test/pignon.test.mjs`, 9 tests)

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- 2026-10-20 : `hauteurMur(m)` (src/form.mjs) = hauteur + (faîtage − hauteur) / 2 si le faîtage dépasse la hauteur ; utilisée par `toEngine` (surface du mur) et par l'indication « Surface brute » de l'interface. La longueur du mur reste la largeur du pignon, donc les ponts thermiques avec le plancher sont inchangés. Champ « Hauteur au faîtage (m) » facultatif dans chaque mur du mode avancé, avec la consigne de ne pas le renseigner sous des combles perdus (le triangle y est hors volume chauffé). Validation : faîtage > hauteur du mur et ≤ 3 × cette hauteur, ou vide. Sauvegarde : champ ajouté au modèle (anciens fichiers = vide).
- Mode simple non modifié, mesuré : sur les maisons à combles aménagés de l'ADEME (hors échantillon 530 et 643 maisons) le biais médian est de −1,0 % et −0,6 % et le rapport de déperdition de toiture ours/ADEME vaut 1,0 : le triangle du pignon n'y manque pas (`scratch_debug/ademe_comble.mjs`). À l'inverse les combles perdus ont un biais de −8,5 %, sans lien avec les pignons.
- `npm test` : 427 tests.
