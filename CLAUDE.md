# Estimateur DPE Maison

Application web (fichier HTML unique) qui estime le DPE d'une maison individuelle avec le moteur Open3CL
(`@open3cl/engine`, méthode 3CL-DPE 2021, coefficient élec 1,9 depuis le 01/01/2026). Estimation indicative, sans valeur légale.

## Démarrage
    npm install
    node build_app.mjs            # -> dist/estimateur-dpe.html (bundle esbuild + app/app.html)
    node test_synth.mjs           # maison synthétique, calcul en Node
    npm test                      # 323 tests (unitaires + UI jsdom, node:test), reconstruit dist/ avant ; npm run test:coverage pour la couverture
node package_deploy.mjs       # tests + build + archive de déploiement -> releases/estimateur-dpe-<version>-<date>.zip
node smoke_ui.mjs             # test Chromium/Playwright de la page (adapter l'import de playwright)

## Architecture
- `src/zones.mjs` : code postal / département -> zone climatique H1a..H3.
- `src/builder.mjs` : état du formulaire (vocabulaire simple) -> objet DPE ADEME attendu par le moteur
  (parois, baies, ponts thermiques générés depuis la géométrie, ventilation, chauffage multi-installations + appoint bois, ECS).
- `src/compute.mjs` : `compute(state)` (mode `set_bug_for_bug_compat`, inertie, appel `calcul_3cl`) et `summarize()`.
- `src/engine-entry.mjs` : point d'entrée du bundle navigateur (global `Open3CL`).
- `src/form.mjs` : logique du formulaire sans DOM (catalogues de générateurs `FAM`/`ECS_FAM`, état par défaut `SAMPLE`, conversion `toEngine(S)`, `validate(S)`), exposée à l'UI via le global `Open3CL`.
- `src/simple.mjs` : mode simple (réponses simples -> murs, planchers, toiture, fenêtres par façade, ventilation) ; `S.mode` = 'simple' | 'avance'.
- `src/uncertainty.mjs` : champs incertains (liste de valeurs ou intervalle) -> fourchette d'EP/GES, probabilités d'étiquette, champs influents (`S.incertitudes`, bouton ≈ dans l'UI).
- `src/reglementation.mjs` : jalons datés du coefficient de conversion de l'électricité (2,3 / 1,9 / 1,7) et interdictions de location (G 2025, F 2028, E 2034), avec sources.
- `src/persist.mjs` : sauvegarde de la saisie (localStorage, export/import JSON validé, version de format).
- `app/app.html` : interface (rendu du formulaire, listes d'options, événements, panneau de résultats). Marqueur `/*__BUNDLE__*/` remplacé au build.
- `roundtrip.mjs` (+ `roundtrip_lib.mjs`) : rejoue de vrais DPE ADEME (299 XML de test d'Open3CL) en les convertissant en état de formulaire.
  Fixtures : `git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine` ; `npm run validate` compare à `validation/baseline.json` (voir `validation/README.md`).
- `validation/` : `npm run validate` (XML Open3CL détaillés + mode simple sur l'open data ADEME, baselines versionnées) ; `ademe.mjs` convertit une ligne ADEME en réponses simples.
- `validate_maisons.mjs`, `strip_check.mjs`, `ablate_fields.mjs`, `check_zones.mjs` : validations du moteur.
- `scratch_debug/` : scripts de mise au point, jetables.

## Résultats de validation (50 maisons reproductibles sur 130)
EP à ±10 % : 50/50 ; même étiquette énergie 39/50, à une étiquette près 48/50 ; biais médian ≈ −0,4 % (voir validation/README.md).
Exclus : ECS multiples, chaudières saisies à la plaque, vérandas, climatisation, solaire thermique, U saisis directement, générateurs génériques.

## Pistes
- Gérer les cas exclus (ECS multiples, `carac_*_saisies`, clim, solaire thermique, vérandas, U saisis) ; le photovoltaïque est géré.
- Masques solaires, murs mitoyens, plusieurs plafonds/planchers avec rattachement mur par mur plus fin.
- Tester l'UI sur mobile (barre de résultat fixe en bas sous 960 px) et en thème sombre.
- Les familles de générateurs (`FAM`, `ECS_FAM` dans `src/form.mjs`) mappent des plages d'ids d'énumération ; contrôlées contre `enums.js` par `test/catalogues.test.mjs`.
- Pièges moteur : `presence_joint` non défini = « sans joints » ; `tv_rendement_distribution_ch_id` requis pour émetteurs « sans réseau » ; `pn` par défaut = 1,2·GV·(19−tbase)/0,95³.

## Tickets
Backlog et règles : `tickets/BACKLOG.md`, `tickets/README.md` (cadre dans `cadre.txt`). Un commit par ticket, préfixé `T-XXXX:`.

## Corpus de DPE réels
`dpe_reels/` (README = sources, licences, limites). `node fetch_ademe_opendata.mjs [n] [depuis]` récupère un échantillon de maisons depuis l'open data ADEME.
