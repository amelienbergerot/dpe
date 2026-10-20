# T-0008 — Mode simple et mode avancé du formulaire

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** aucune (précède T-0009)

## Contexte / pourquoi
Pitch : un mode « simple » (peu de questions, valeurs par défaut sensées déduites de l'année de construction, de la zone, etc.) et un mode « avancé » exposant tous les détails du moteur pour affiner. Le formulaire actuel mélange les deux.

## Approche envisagée
Classer chaque champ de `app/app.html` en essentiel / avancé ; bascule persistante (localStorage) ; l'état de formulaire reste unique, le mode n'affecte que l'affichage et les défauts. Les champs avancés non renseignés retombent sur les défauts du builder.

## Critères d'acceptation
- Bascule simple/avancé sans perte de saisie. ✔ (simple -> avancé garde le détail ; avancé -> simple demande confirmation car le détail est remplacé)
- Mode simple : estimation complète avec ≤ ~15 champs. ✔ (13 questions + bloc « Préciser » facultatif)
- Mode avancé : tous les champs que `builder.mjs` sait exploiter sont saisissables. ✔ (formulaire existant ; plancher intermédiaire lourd et refends restent non exposés)
- Même résultat entre les deux modes à données identiques (test). ✔
- `smoke_ui.mjs` couvre les deux modes. ✔ via `test/ui_mode.test.mjs` (jsdom, 10 tests) ; `smoke_ui.mjs` (Playwright) non modifié.

## Proposition de champs (2026-10-20, à valider par l'utilisateur)
Base : sensibilité de l'EP de la maison d'exemple (141 kWh/m²/an, classe C) à chaque champ, un seul champ modifié à la fois (`scratch_debug/sensibilite.mjs`). « Écart » = variation d'EP en kWh/m²/an pour les autres valeurs plausibles.

**Mode simple : 12 questions**
| # | Question | Écart | Défauts / remarques |
|---|----------|-------|---------------------|
| 1 | Code postal | −43 à +15 | zone climatique déduite |
| 2 | Altitude (< 400 / 400-800 / > 800 m) | +35 (400-800) | choix filtré selon la zone (voir T-0021) |
| 3 | Année de construction | −22 à +5 | pilote aussi les valeurs par défaut |
| 4 | Surface habitable | −39 à +28 | |
| 5 | Nombre de niveaux | 0 sur l'exemple, mais fixe l'emprise au sol et la toiture | sert à dériver la géométrie |
| 6 | Isolation des murs : non isolés / < 10 cm / ≥ 10 cm / je ne sais pas (selon l'année) | **−25 à +150** | champ n°1 en influence : candidat prioritaire aux fourchettes (T-0009) |
| 7 | Isolation de la toiture : non isolée / ~10 cm / ≥ 20 cm / je ne sais pas | −2 à +25 | |
| 8 | Fenêtres : simple / double / triple vitrage | −2 à +8 | menuiserie, volets, joints : défauts |
| 9 | Ventilation : naturelle / VMC simple flux / VMC double flux | −23 à +12 | |
| 10 | Chauffage principal (famille d'appareil) | −49 à +46 | |
| 11 | Âge de l'appareil (tranche d'années) | −22 à +10 | |
| 12 | Eau chaude : avec le chauffage / ballon électrique / thermodynamique / gaz | −13 à +20 | |

Option « Préciser » (repliée) : isolation du plancher bas (−11 à +2), surface vitrée (±2), poêle bois d'appoint (+4).

**Dérivé automatiquement en mode simple** : maison rectangulaire à 4 façades (emprise = surface / niveaux, hauteur sous plafond 2,5 m), plancher bas sur terre-plein et toiture en combles perdus de même emprise, surface vitrée ≈ 15 % de la surface habitable répartie sur les 4 façades, 1 porte d'entrée, matériau et doublage « inconnus » (le moteur applique ses valeurs par défaut de la période), émetteurs = radiateurs à eau (ou électriques pour un chauffage électrique), régulation et programmation par défaut de la famille, ECS mixte quand l'appareil le permet.

**Mode avancé** : tout le formulaire actuel (murs un par un avec orientation et dimensions, matériaux, doublage, planchers et toitures multiples, fenêtres détaillées, portes, émetteurs, régulation, programmation, appoint, puissance, ECS détaillée) + options existantes non exposées dans l'interface (plancher intermédiaire lourd, refends : ≈ 260 W/K sur les fixtures, cf. T-0017).

**Peu influents (avancé uniquement)** : gaz et épaisseur de lame, joints, ventouse, générateur hors volume chauffé, régulation pièce par pièce, hauteur sous plafond, épaisseur des murs, porte d'entrée (≤ 3 chacun).

## Questions ouvertes
- La liste ci-dessus convient-elle (12 questions) ? Ajouter/retirer des champs ?
- Surface vitrée par défaut 15 % et répartition égale sur les 4 façades : acceptable pour le mode simple ?
- En mode simple, l'altitude est-elle posée à tout le monde ou seulement quand le code postal est en zone de montagne ?

## Décisions utilisateur (2026-10-20) et avancement
- Liste des 12 questions validée ; **ajouter** : combles perdus / aménagés ; fenêtres = **nombre de fenêtres par façade** (sud, nord, est, ouest) au lieu de 15 % de la surface ; altitude demandée **systématiquement**.
- Suggestions d'autres options simples proposées à l'utilisateur : pièces d'eau éloignées (+20 kWh/m²), isolation du plancher bas (−11), type d'émetteurs (+13), poêle bois d'appoint (+4) ; menuiserie et volets (±3) restent en avancé.

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
- 2026-10-20 : implémenté. `src/simple.mjs` (réponses simples -> murs, plancher bas, toiture, fenêtres, porte, ventilation, âge des émetteurs) ; `S.mode` ('simple' | 'avance') et `S.simple` dans l'état unique du formulaire ; `defaultState()` (maison d'exemple en mode simple) pour le premier chargement et la réinitialisation ; `SAMPLE()` reste la maison détaillée de référence des tests (mode avancé).
- Mode simple : en modifiant un champ, `applySimple` regénère le détail ; le chauffage et l'eau chaude restent les mêmes champs que le mode avancé (une seule installation en mode simple). Bloc « Préciser » : isolation du plancher bas, émetteurs (chaudières à eau), appoint bois, pièces d'eau éloignées.
- Persistance (`persist.mjs`) : `mode` et `simple` ajoutés sans changer `FORMAT_VERSION` (champs additifs) ; une sauvegarde sans `mode` est lue en mode avancé ; en mode simple le détail importé est toujours regénéré (un détail falsifié est ignoré).
- Valeur par défaut du mode simple : 198 kWh/m²/an, classe D (isolation « selon l'année de construction » 1975), contre 141 kWh/m² (C) pour la maison détaillée de `SAMPLE` dont les murs sont isolés à 6 cm : écart attendu.
- Hypothèses à valider sur DPE réels (T-0018) : maison rectangulaire 1,5:1, facteur de rampant 1,15, fenêtre type 1,2 × 1,2 m, porte au nord, volets roulants, menuiserie bois avant 1990.
- Observation : sur des murs peu isolés (« selon l'année »), ajouter des fenêtres ne dégrade pas le résultat (U fenêtre ≈ U mur + apports solaires) ; sur murs bien isolés, si. Test de cohérence adapté.
- Tests : `test/simple.test.mjs` (19), `test/ui_mode.test.mjs` (10), 4 tests de persistance du mode ; `npm test` : 230 tests, couverture lignes 100 %, branches 87 % ; `npm run validate` inchangé (le builder n'a pas bougé).
