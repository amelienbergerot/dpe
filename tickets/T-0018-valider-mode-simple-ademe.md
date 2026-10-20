# T-0018 — Valider le mode simple sur les DPE ADEME open data

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0008 (mode simple), T-0009 (fourchettes)

## Contexte / pourquoi
Le jeu open data ADEME (200 maisons dans `dpe_reels/ademe_opendata/`, extensible) n'a pas de géométrie détaillée : on ne peut pas rejouer ces DPE comme les XML. En revanche ses champs (surface, année, zone, qualités d'isolation, générateur de chauffage et d'ECS, énergie) correspondent à ce que demande le mode simple. On peut mesurer si le mode simple retrouve la bonne étiquette, et si la fourchette de T-0009 contient la valeur réelle.

## Approche envisagée
Convertir chaque ligne en état « mode simple » (qualité d'isolation → valeurs par défaut/incertitudes), calculer, comparer EP et étiquette à `conso_5_usages_par_m2_ep` / `etiquette_dpe`, taux de couverture des fourchettes. Rapport + baseline comme T-0013.

## Critères d'acceptation
- Taux de même étiquette / à une étiquette près / valeur réelle dans la fourchette, mesurés sur ≥ 200 DPE et consignés. ✔ (200 DPE versionnés + 1 641 DPE hors échantillon)
- Intégré à `npm run validate` (baseline). ✔ (`validation/baseline_ademe.json`, seuils `SEUILS_ADEME`)

## Journal
- 2026-10-20 : ticket créé en clôturant T-0013.

## Décisions / tests / problèmes
- 2026-10-20 : `validation/ademe.mjs` convertit une ligne ADEME en réponses du mode simple (code postal, altitude, période -> année représentative, surface, niveaux, qualités d'isolation, type de combles, vitrage, ventilation, générateur de chauffage et d'eau chaude retrouvés par libellé exact dans `enums.js`, appoint bois) ; `ademe_lib.mjs` calcule et synthétise ; `ademe_run.mjs` en ligne de commande ; `npm run validate` compare l'échantillon versionné de 200 maisons à `baseline_ademe.json`.
- **Exclusions** (≈ 36 %) : deux installations de chauffage (31 %), second générateur non bois, générateur de chauffage ou d'ECS non proposé (PAC hybrides…), qualité absente.
- **Protocole** : 200 maisons = calibration (celles du dépôt) ; 800 maisons suivantes de l'API (tri aléatoire déterministe de l'ADEME, lignes 200-999) = analyse des écarts ; **1 000 maisons suivantes (1000-1999) = test hors échantillon**, lu une seule fois à la fin. Les fichiers hors échantillon restent dans `refs/` (non versionnés ; `fetch_ademe_opendata.mjs n` les recrée, l'ordre est stable).
- **Premier constat** (qualité « insuffisante » traduite en « non isolé ») : biais +15 à +19 %, déperdition des murs 2,2 fois trop forte pour les murs « insuffisants », même pour des maisons de 1978-1988 : « insuffisante » est un indicateur de performance, pas « sans isolant ». Traduction retenue : « je ne sais pas (selon l'année) » avec candidats {aucune, moins de 10 cm, selon l'année} pour la fourchette ; idem pour la toiture.
- Mesure de la surface vitrée sur les 50 DPE XML : médiane 12,8 % de la surface habitable (33 % sud, 23 % nord, 23 % est, 20 % ouest) -> `fenetresSuggerees(sh)`, affiché comme aide à la saisie dans le mode simple et utilisé par la validation (l'ADEME ne publie pas le nombre de fenêtres).
- **Résultats** (mode simple, valeurs de l'ADEME traduites en réponses) :

| Échantillon | Maisons | EP ±10 % | EP ±20 % | Même étiquette | À une étiquette près | Biais médian | Fourchette ±0 / ±10 / ±20 % |
|---|---|---|---|---|---|---|---|
| 200 (calibration, baseline) | 129 | 33 % | 52 % | 47 % | 84 % | −7,2 % | 58 / 76 / 89 % |
| 1 000 (hors échantillon) | 641 | 31 % | 57 % | 47 % | **88 %** | −4,5 % | 53 / 72 / 86 % |

- **Lecture** : avec les réponses « de bonne foi » d'un occupant et sans géométrie, le mode simple trouve la bonne étiquette dans 47 % des cas et à une étiquette près dans 88 %. C'est le niveau de précision à annoncer (≈ ±20 % sur l'EP). La fourchette sur l'isolation seule couvre 53 % des valeurs réelles, 86 % avec une marge de ±20 % : l'isolation n'est pas la seule source d'écart. Le mode avancé reste nécessaire pour une estimation précise (XML : 50/50 à ±10 %).
- **Sources d'écart restantes** (déperditions comparées poste par poste, `scratch_debug/ademe_postes.mjs`) : ponts thermiques ×0,6 (plancher intermédiaire, refends non générés ; ×0,16 pour les murs « très bien isolés », isolation par l'extérieur), portes ×0,8, murs « très bonne » ×1,6 (la réponse maximale « 10 cm ou plus » sous-estime l'isolation), géométrie d'une maison rectangulaire isolée sans mitoyenneté. Suites : T-0023 (ponts du mode simple) ; mitoyenneté dans T-0007.
- Tests : `test/ademe.test.mjs` (16) ; `test/ui_mode.test.mjs` (aide fenêtres). `npm test` : 309 tests.
