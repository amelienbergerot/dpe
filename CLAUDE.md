# Estimateur DPE Maison

Application web (fichier HTML unique) qui estime le DPE d'une maison individuelle avec le moteur Open3CL
(`@open3cl/engine`, méthode 3CL-DPE 2021, coefficient élec 1,9 depuis le 01/01/2026, 1,7 au 01/01/2027). Estimation indicative, sans valeur légale.
Présentation et usage : `README.md`. Règles de travail (tickets, commits, tests) : `cadre.txt` et `tickets/README.md`.

## Démarrage (Node ≥ 22.2)
    npm install
    npm run build                 # -> dist/estimateur-dpe.html (bundle esbuild + app/app.html), dist/ n'est pas versionné
    npm test                      # 427 tests (unitaires + UI jsdom, node:test) ; reconstruit dist/ avant ; npm run test:coverage pour la couverture
    npm run validate              # DPE réels : XML Open3CL (fixtures dans refs/) + mode simple sur l'open data ADEME ; npm run validate:update pour changer les baselines
    npm run deploy                # tests + build + archive releases/estimateur-dpe-<version>-<date>.zip
    git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine   # fixtures de validation (non versionnées)

## Architecture
- `src/zones.mjs` : code postal / département -> zone climatique H1a..H3 ; `altitudesPossibles(zone)` (pas de « > 800 m » en H1a, H2a, H2b).
- `src/builder.mjs` : état « moteur » (vocabulaire simple) -> objet DPE ADEME attendu par le moteur (parois, baies, ponts thermiques générés depuis la géométrie,
  ventilation, chauffage multi-installations et générateurs secondaires, ECS multiples, photovoltaïque, climatisation, U saisis).
- `src/form.mjs` : logique du formulaire sans DOM : catalogues `FAM` / `ECS_FAM` / `JOULE` / `EAU_EM`, état par défaut `SAMPLE()` (maison détaillée, mode avancé) et `defaultState()` (exemple en mode simple), `toEngine(S)`, `validate(S)`.
- `src/simple.mjs` : mode simple : réponses simples (`S.simple`) -> murs, planchers, toiture, fenêtres par façade, ventilation, mitoyenneté (`applySimple`).
- `src/compute.mjs` : `compute(state)` (mode `set_bug_for_bug_compat`, inertie, `calcul_3cl`, erreurs explicites) et `summarize()`.
- `src/uncertainty.mjs` : champs incertains (`S.incertitudes`, bouton ≈) -> fourchette d'EP / GES, probabilités d'étiquette, champs influents.
- `src/reglementation.mjs` : jalons datés du coefficient électricité (2,3 / 1,9 / 1,7) et interdictions de location (G 2025, F 2028, E 2034), avec sources.
- `src/persist.mjs` : localStorage, export / import JSON défensif et versionné.
- `src/engine-entry.mjs` : point d'entrée du bundle navigateur (global `Open3CL`) : tout ce que l'UI utilise doit y être ré-exporté.
- `app/app.html` : interface (rendu, événements, panneaux de résultats). Marqueur `/*__BUNDLE__*/` remplacé au build.
- `roundtrip.mjs` + `roundtrip_lib.mjs` : rejouent de vrais DPE (XML) en les convertissant en état builder (`dpeToState`) ; `validation/` compare à des baselines.
- `validation/` : `run.mjs`, `compare.mjs` (seuils), `ademe.mjs` / `ademe_lib.mjs` / `ademe_run.mjs` (mode simple vs open data ADEME), `couverture.mjs` (fourchettes), README = résultats et analyse.
- `tools/` : `zip.mjs` (écriture ZIP sans dépendance), `engine_checks/` (contrôles du moteur seul, hors formulaire).
- `dpe_reels/` : corpus (README = sources, licences, limites). `node fetch_ademe_opendata.mjs [n] [depuis]` récupère des maisons de l'open data ADEME (ordre de l'API stable).
- `scratch_debug/` : scripts de diagnostic jetables (analyses citées dans les tickets).
- `tickets/` : `BACKLOG.md` (index), un fichier par ticket (décisions, mesures, tests).

## Résultats de validation (102 maisons reproductibles sur 130, XML Open3CL ; moteur 1.9.0)
EP à ±10 % : 92/102 ; même étiquette énergie 76/102, à une étiquette près 100/102 ; biais médian ≈ +0,4 %.
Mode simple sur l'open data ADEME (646 maisons hors échantillon) : même étiquette 49 %, à une étiquette près 88 %, EP à ±20 % 58 %. Ces chiffres alimentent le pied de page de l'appli au build (`validation/baseline.json`, `validation/ademe_hors_echantillon.json`). Détails : `validation/README.md`.
Exclus de la validation XML : générateurs génériques (20), ECS en configuration complexe (6), chauffage complexe restant (7). Solaire thermique non géré (2 % des maisons).

## Pièges connus
- Moteur : `presence_joint` non défini = « sans joints » ; `tv_rendement_distribution_ch_id` requis pour émetteurs « sans réseau » ; `pn` par défaut = 1,2·GV·(19−tbase)/0,95³ ; la méthode de saisie 2 (puissance) ne change rien si `pn` est déjà fourni.
- Drapeau XML `paroi_ancienne` (enduit isolant) : pas toujours appliqué par le logiciel d'origine ; le roundtrip choisit la variante la plus proche du DPE (`resoudreEnduit`). Valeur par défaut du formulaire : pas d'enduit.
- Altitude « > 800 m » impossible en H1a, H2a, H2b ; ids d'énergie / de générateurs : toujours vérifier dans `enums.js` (`test/catalogues.test.mjs`).
- Windows : les fichiers sont en CRLF dans l'arbre de travail (avertissements git « LF will be replaced » sans conséquence).
- Les tests d'interface lisent `dist/estimateur-dpe.html` : `npm test` le reconstruit (`pretest`) ; pour lancer un seul fichier, faire `npm run build` avant.

## Pistes (voir `tickets/BACKLOG.md`)
- Générateurs « génériques » et PAC hybrides non proposés dans l'interface (décision T-0016). Les ponts thermiques du mode simple ont été analysés (T-0023) : rien à corriger par défaut.
- Interface mobile (barre de résultat fixe en bas sous 960 px) et thème sombre (T-0001) : jamais testés sur de vrais écrans.
- Suivi du projet d'assouplissement des interdictions de location (T-0022) ; vérifier le texte de l'arrêté du 19 août 2026 (coefficient 1,7) sur Légifrance.
