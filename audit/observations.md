# Observations
(format : ID / Domaine / Sévérité / Confiance / Localisation / Constat / Preuve / Impact / Recommandation / Statut)

## OBS-001
- Domaine : Frontend / configuration
- Sévérité : ÉLEVÉ — Confiance : CONFIRMÉ (lecture)
- Localisation : app/app.html:1-5 ; dist/estimateur-dpe.html (début)
- Constat : la page n'a ni `<!doctype html>`, ni `<html lang="fr">`, ni `<meta charset="utf-8">`, ni `<meta name="viewport">`.
  Ligne 1 = `<title>`, ligne 2 = `<meta name="claude:viewport-fit-sides" content="cover">` (méta propre à un environnement d'artifact, sans effet ailleurs).
  Les media queries `max-width:959px` (l.80,116,151) supposent un viewport mobile.
- Preuve : `head -c 400 dist/estimateur-dpe.html` ; `grep -o '<meta[^>]*>'` -> seule la méta claude:… (+ chaînes internes au bundle).
- Impact : (1) mode quirks ; (2) sur mobile, viewport par défaut ~980 px -> la mise en page mobile (barre basse, 1 colonne) ne s'active pas ;
  (3) encodage deviné si le serveur n'envoie pas `charset` -> risque de mojibake sur tous les accents ; (4) lecteurs d'écran : langue non déclarée.
  T-0001 (« mobile jamais testé sur de vrais écrans ») : cohérent avec ce défaut non détecté. Les tests jsdom ne peuvent pas le voir.
- Recommandation : ajouter doctype, lang, charset, viewport dans app/app.html ; test UI qui vérifie leur présence dans dist/.
- Statut : ouvert

## OBS-002
- Domaine : Robustesse / exactitude (date)
- Sévérité : MOYEN — Confiance : CONFIRMÉ (lecture moteur)
- Localisation : src/builder.mjs:481 (`date_etablissement_dpe: st.date || new Date()...`) ; node_modules/@open3cl/engine/conso.js:175 (getCoefCout), :362 (réseau de chaleur)
- Constat : la date du DPE envoyée au moteur est la date du jour ; le moteur l'utilise pour le barème de coûts et l'arrêté réseau de chaleur.
  Le coefficient EP principal reste `coef_ep` (1,9) quelle que soit la date (engine.js:641) ; la classe 1,7 est un calcul séparé (`classe_bilan_dpe_2027`).
  => le résultat dépend de l'horloge du navigateur (coûts) et, après le 01/01/2027, l'étiquette principale affichée restera celle à 1,9 sauf si l'UI bascule (À VÉRIFIER dans app.html).
- Impact : non-déterminisme temporel des calculs (tests de baseline potentiellement dépendants de la date, À VÉRIFIER) ; risque d'affichage d'une étiquette périmée au 01/01/2027.
- Recommandation : injecter explicitement la date ; décider/documenter quelle étiquette est « principale » après 2027 ; test figé dans le temps.
- Statut : à compléter (UI, tests)

## OBS-003
- Domaine : Qualité du code (code mort)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ
- Localisation : src/builder.mjs:241-243 (bloc `if (st.refendsLongueur && ...) { // commentaire }` vide) ; src/form.mjs:148 (`const c0=S.ch[0],f0=famCh(c0.fam);` jamais utilisés : grep -> une seule occurrence)
- Constat : code mort laissé après T-0035 (refends) et extraction T-0015. Contraire à cadre.txt (« nettoyage du code mort » : principe projet).
- Recommandation : supprimer ; activer un linter no-unused-vars / no-empty.
- Statut : ouvert

## OBS-004
- Domaine : Robustesse (builder)
- Sévérité : FAIBLE (latent) — Confiance : CONFIRMÉ (lecture)
- Localisation : src/builder.mjs:260
- Constat : `p.largeur && p.hauteur ? 2 * (p.largeur + p.hauteur) : ...` sans conversion Number : avec des chaînes, `+` concatène -> NaN -> pont thermique silencieusement omis (addPt ignore l <= 0/NaN).
  toEngine (form.mjs:131) ne transmet jamais largeur/hauteur de porte : branche inatteignable depuis l'UI ; atteignable via roundtrip (À VÉRIFIER roundtrip_lib).
- Recommandation : Number() explicite + test.
- Statut : à vérifier (roundtrip_lib)

## OBS-005
- Domaine : Robustesse (multi-installations de chauffage)
- Sévérité : MOYEN — Confiance : PROBABLE (à démontrer par exécution)
- Localisation : src/builder.mjs:291-293 vs 386-389 ; src/form.mjs validate (aucun contrôle des surfaces de chauffage)
- Constat : chauffage : `surf = Number(c.surface) || (n===1 ? sh : sh - surfaceChauffeeTotale)` sans plancher à 0 ; deux installations sans surface -> chacune sh (double comptage) ;
  somme > sh -> surface négative. L'ECS fait `Math.max(0, …)` et validate() contrôle les surfaces ECS, pas celles du chauffage.
- Recommandation : contrôle de validation des surfaces chauffées (somme ≤ sh, au plus une installation « reste ») + test.
- Statut : à démontrer

## OBS-006
- Domaine : Robustesse (import)
- Sévérité : MOYEN — Confiance : CONFIRMÉ (lecture) / effet à démontrer
- Localisation : src/persist.mjs:115-121 ; src/form.mjs:133-151
- Constat : l'import vérifie `fam` (chauffage, ECS) mais pas `modele` (id générateur) vis-à-vis de `famCh(fam).ids`, ni `appoint.gen` vs APPOINT_IDS,
  ni `emIdx`, ni bornes numériques (nombre de fenêtres négatif, sh énorme...). Les nombres finis sont acceptés tels quels (ajuster l.33).
  Un fichier (ou un localStorage d'une ancienne version) peut produire une combinaison famille/générateur incohérente calculée sans erreur.
- Recommandation : valider modele ∈ ids de la famille au chargement, borner les nombres ; tests.
- Statut : ouvert (démonstration à faire)

## OBS-007
- Domaine : Qualité / maintenabilité
- Sévérité : MOYEN — Confiance : CONFIRMÉ (mesure)
- Localisation : src/form.mjs (14 lignes > 200 car., max 319), app/app.html (79 lignes > 200 car., max 802), roundtrip_lib.mjs (15 lignes > 200, max 711)
- Constat : style compressé (clés d'une lettre `k,e,em,off`, plusieurs instructions par ligne) dans form.mjs/app.html alors que builder.mjs/uncertainty.mjs sont aérés. Deux styles coexistent.
- Impact : relecture et diff difficiles, erreurs de saisie d'ids difficiles à repérer.
- Recommandation : formateur (prettier) + reformatage progressif, en commit séparé sans changement fonctionnel.
- Statut : ouvert

## OBS-008
- Domaine : Qualité (commentaire faux)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ
- Localisation : src/simple.mjs:86-87
- Constat : commentaire « pignons mitoyens (est, puis ouest) » alors que le code met 'ouest' pour « un » puis ['ouest','est'].
- Statut : ouvert

## OBS-009
- Domaine : Qualité (redondance)
- Sévérité : INFORMATION — Confiance : CONFIRMÉ
- Localisation : src/compute.mjs:33-39 ; node_modules/@open3cl/engine/engine.js:77 (`calcul_3cl` appelle déjà `set_bug_for_bug_compat()` à chaque appel)
- Constat : le garde `compatSet` est redondant. compute() remplace aussi temporairement console.log/error/warn (état global ; restauré en finally) : OK en synchrone.
- Statut : info

## OBS-010
- Domaine : Maintenabilité (duplication de logique moteur)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ (lecture)
- Localisation : src/compute.mjs:63-80 (seuilsClasses), :91 (classe finale) ; src/uncertainty.mjs:103 ; src/reglementation.mjs:46 (pire)
- Constat : seuils A-F recopiés du moteur (valeurs par défaut en dur) et calcul « pire étiquette » écrit 3 fois.
- Impact : dérive si le moteur change ses seuils (ex. arrêté 2027 « A0 » mentionné reglementation.mjs:8).
- Recommandation : une seule fonction `pire` ; test croisant seuilsClasses avec le classement réel du moteur (À VÉRIFIER s'il existe).
- Statut : vérifier tests

## OBS-011
- Domaine : Frontend / robustesse (bug)
- Sévérité : MOYEN — Confiance : CONFIRMÉ (lecture du flux)
- Localisation : app/app.html:957 (del-pb) et :959 (del-ph) ; comparer :955 (del-mur)
- Constat : à la suppression d'un plancher bas/haut d'indice i, les murs rattachés à un indice > i ne sont pas décalés (seuls ceux ≥ nouvelle longueur retombent à 0).
  Ex. 3 planchers, mur rattaché au n°1, suppression du n°0 -> le mur reste à 1 = l'ancien n°2. del-mur, lui, décale correctement baies/portes.
- Impact : rattachement mur/plancher faux en silence -> ponts thermiques plancher/mur (builder.mjs:228-237) calculés avec le mauvais plancher.
- Recommandation : même logique de décalage que del-mur ; test UI (ui.test) multi-planchers.
- Statut : ouvert

## OBS-012
- Domaine : Frontend / concurrence (fourchette)
- Sévérité : MOYEN — Confiance : CONFIRMÉ (lecture), non reproduit
- Localisation : app/app.html:906-913 (recalc), :798-810 (launchRange)
- Constat : quand la saisie devient invalide (l.910) ou que compute lève (l.912), ni `rangeRun` n'est incrémenté ni `rangeTimer` annulé.
  Un calcul de fourchette programmé (setTimeout 250 ms) ou en cours (calculerFourchette par lots) se poursuit et appelle renderRange(f) puisque id===rangeRun.
  Dans le chemin catch (l.912), renderRange(null) n'est même pas appelé.
- Impact : fourchette périmée affichée à côté de « Calcul impossible » ; calculs inutiles.
- Recommandation : une fonction « annulerFourchette » (clearTimeout + ++rangeRun + renderRange(null)) appelée dans les deux chemins d'échec ; test jsdom.
- Statut : ouvert

## OBS-013
- Domaine : Persistance / intégrité des données utilisateur
- Sévérité : MOYEN — Confiance : CONFIRMÉ (lecture du flux) ; scénario à reproduire
- Localisation : app/app.html:280-281, :908 ; src/persist.mjs:137-145 (loadFromStorage avale toute erreur), :54 (version future refusée)
- Constat : si la sauvegarde locale est illisible pour cette version (format plus récent après retour à une ancienne version en cache, limites durcies, JSON tronqué),
  loadFromStorage renvoie null -> defaultState() -> le premier recalc() réécrit STORAGE_KEY avec l'exemple, sans message.
- Impact : perte silencieuse de la saisie de l'utilisateur (seule copie si pas d'export). Probabilité accrue dès qu'un FORMAT_VERSION 2 existera.
- Recommandation : distinguer « absent » de « illisible » ; en cas d'illisible, conserver le texte brut sous une autre clé et prévenir l'utilisateur ; test.
- Statut : ouvert

## OBS-014
- Domaine : Qualité (code mort / incohérences UI)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ
- Localisation : app/app.html:469 (`eauOk` jamais lu) ; :712 (`const surlignePont=false;` puis utilisé dans des conditions toujours fausses) ;
  :272 (`MAX_ECS_EXTRA=2` redéfini alors qu'il est exporté par form.mjs/engine-entry) ; :472 (3 installations max) vs persist.mjs:12 (`ch: [1, 10]`).
- Recommandation : supprimer, importer la constante, aligner les limites.
- Statut : ouvert

## OBS-015
- Domaine : Robustesse (dates UTC)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ (lecture)
- Localisation : app/app.html:645 ; src/builder.mjs:481 ; src/persist.mjs:149
- Constat : « date du jour » = `new Date().toISOString().slice(0,10)` = date UTC. En France, entre minuit et 1 h/2 h locale, c'est la veille :
  le 01/01/2027 tôt le matin, la frise afficherait encore 2026 « en vigueur ».
- Recommandation : date locale (getFullYear/getMonth/getDate) centralisée dans un helper testé.
- Statut : ouvert

## Vérifié sans problème (sécurité frontend)
- XSS : toutes les valeurs saisies/importées rendues via innerHTML passent par `esc()` (l.284) : noms (txt, sel/murOpts), libellés, messages moteur (l.889), erreurs (l.895-896), 3D (l.669,679,688), fourchette (l.629).
  Attributs toujours entre guillemets doubles -> l'absence d'échappement de `'` dans esc() est sans conséquence aujourd'hui (risque si un attribut entre apostrophes est ajouté).
  Nom de fichier importé affiché via textContent (l.976). Pas d'eval / new Function dans app.html.

## OBS-016
- Domaine : Tests / documentation de la validation (fiabilité annoncée)
- Sévérité : ÉLEVÉ — Confiance : CONFIRMÉ (lecture + grep)
- Localisation : roundtrip_lib.mjs:25-156 (dpeToState) ; src/form.mjs:118-158 (toEngine) ; app/app.html pied de page (« décrites dans ce formulaire (mêmes parois, fenêtres, chauffage, eau chaude) »)
- Constat : la validation « mode avancé » (92/102 à ±10 %) passe par dpeToState -> buildDpe, PAS par l'état du formulaire ni toEngine.
  dpeToState fournit au builder des entrées que le formulaire ne peut pas produire : masqueProche, retourIsolation, dormant, doubleFenetre, surfaceOpaque,
  u0, carac (méthode de saisie), reseauIsole, periodeConstruction, inclinaison des baies (comptages grep : form.mjs = 0 pour chacun ; roundtrip_lib ≥ 1).
  Le pied de page indique en outre que les masques solaires ne sont pas couverts par l'outil, alors que la validation les injecte.
- Impact : la précision affichée à l'utilisateur mesure le builder avec des données plus riches que l'interface ; la précision réelle du mode avancé via l'interface n'est pas mesurée.
  toEngine (la conversion réellement utilisée) n'est couvert que par des tests unitaires, pas par la validation sur DPE réels.
- Recommandation : (a) faire passer la validation par un état de formulaire (dpeToFormState -> toEngine -> buildDpe), ou (b) mesurer une variante « entrées accessibles à l'UI » et
  publier ce chiffre ; a minima corriger le libellé du pied de page.
- Statut : ouvert

## OBS-017
- Domaine : Documentation (dérive)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ
- Localisation : CLAUDE.md (« 427 tests », « Node ≥ 22.2 ») ; package.json engines `>=24.12.0` ; validation/README.md (« Résultat de référence (2026-10-20, moteur 1.7.0) » : A 93/102 ±10 %, 77/102 même classe ;
  B même classe 76, biais 0,0 %) vs validation/baseline.json (A ep10 92, memeClasse 76 ; B memeClasse 74, biais 0,54) ; validation/run.mjs:2 (« 50 maisons ») ;
  README validation ADEME calibration « 129 maisons, 52 %, 84 %, −7,2 % » vs baseline_ademe.json (130 convertibles, ep20 69 -> 53 %, une classe 111 -> 85 %, biais −6,12) ;
  CLAUDE.md Architecture omet src/deperditions.mjs et src/maison3d.mjs.
- Preuve : `npm test` sur copie -> « ℹ tests 469 / pass 469 » ; lecture des JSON.
- Recommandation : générer ces chiffres (comme le pied de page) ou les retirer des docs ; vérification automatique de cohérence.
- Statut : ouvert

## OBS-018
- Domaine : Tests (fragilité temporelle)
- Sévérité : FAIBLE à MOYEN — Confiance : CONFIRMÉ (lecture)
- Localisation : test/ui.test.mjs:37,53,64,70 (`await attendre(600)` / 500 ms fixes) ; même motif dans les autres test/ui_*.test.mjs (À VÉRIFIER exhaustivement)
- Constat : les tests UI attendent des délais fixes au lieu d'une condition (debounce 120 ms + fourchette 250 ms + calcul). Sur machine lente/CI chargée -> échecs intermittents.
  Durées mesurées : jusqu'à ~5 s par test fourchette ; suite complète 49 s.
- Recommandation : helper `attendreQue(cond, timeout)` ; exposer un signal « calcul terminé ».
- Statut : ouvert

## Résultat d'exécution
- `npm test` (copie scratchpad, HEAD af8c9f9) : 469 tests, 469 pass, 0 fail, 46,9 s (build 2,29 Mo inclus).

## OBS-019  (le plus impactant fonctionnellement)
- Domaine : Robustesse / exactitude métier (chauffage multi-installations)
- Sévérité : ÉLEVÉ — Confiance : CONFIRMÉ (exécution : scratchpad/scripts/demo.mjs sur copie de HEAD)
- Localisation : src/builder.mjs:291-293 ; src/form.mjs:134 (`surface:+c.surface||undefined`) et validate() (aucun contrôle) ; app/app.html:447 (champ surface affiché seulement si >1 installation), :966 (add-ch avec surface:'')
- Constat : SAMPLE + 2e installation sans surface -> validate() = null, surfaces chauffées [100, 100] pour sh = 100 ; EP 301,0 (E) contre 151,0 (C) avec une seule installation.
  Surface 150 pour la 1re + 2e vide -> [150, -50] acceptés.
- Scénario utilisateur : clic sur « Ajouter une installation » sans remplir les surfaces (elles sont vides par défaut) -> consommation de chauffage doublée, étiquette fausse, aucun message.
- Recommandation : validation (surfaces renseignées sauf la dernière, somme < sh, > 0) + plancher à 0 dans le builder + tests (form, UI).
- Statut : ouvert. Remplace/consolide OBS-005 (désormais CONFIRMÉ).

## OBS-020
- Domaine : Robustesse (validation des entrées)
- Sévérité : MOYEN — Confiance : CONFIRMÉ (exécution)
- Localisation : src/form.mjs:161-191 (validate) ; src/persist.mjs:27-36, 115-121
- Constat (démonstrations) :
  - import ch.fam='gaz', modele=5 (id PAC air/eau) -> accepté, validate null, calcul EP 60 (C) ;
  - baies[0].nombre = -4 (import, ou saisie clavier : `num(...,{min:1})` n'empêche pas la frappe, coerce -> -4) -> validate null, surface_totale_baie = -5,76, calcul effectué ;
  - sh = 1e7 et annee = 9999 -> validate null (annee 9999 -> période 10 « après 2021 »).
- Impact : résultats absurdes présentés comme valides ; données importées incohérentes.
- Recommandation : bornes dans validate() (nombre ≥ 1 entier, sh plausible, année ≤ année courante + 1, surfaces de porte > 0) ; au chargement, modele ∈ famCh(fam).ids sinon modèle par défaut.
- Statut : ouvert (consolide OBS-006)

## OBS-021
- Domaine : Exactitude réglementaire / bombe à retardement (01/01/2027)
- Sévérité : ÉLEVÉ — Confiance : CONFIRMÉ (exécution + lecture)
- Localisation : app/app.html:855-871 (renderResult utilise r.energie.kwhEpM2 / r.classeFinale) ; src/compute.mjs:91,97 (classe_bilan_dpe = coefficient 1,9) ; node_modules/@open3cl/engine/engine.js:641 (coef_ep fixe)
- Constat : l'étiquette principale « ÉTIQUETTE DPE ESTIMÉE » est toujours calculée avec le coefficient 1,9, quelle que soit la date (même EP avec date 2026-10-20 et 2027-06-01).
  Maison tout électrique (SAMPLE joule) : 189 kWh/m² D (1,9) vs 169 C (1,7). À partir du 01/01/2027 (dans 73 jours à la date de l'audit), le titre affichera D alors que le panneau
  « Évolutions réglementaires » marquera 1,7 « en vigueur » (C) : incohérence visible et résultat principal périmé. Aucun ticket ne prévoit cette bascule (grep tickets).
- Recommandation : choisir l'étiquette principale via jalonA(date du jour) (reglementation.mjs existe déjà) ; test avec date injectée avant/après 2027-01-01.
- Statut : ouvert. Précise OBS-002 (la date n'influence que coûts/réseau de chaleur : coût 1382 € avec date 2023-06-01 vs 1686 € en 2026).

## OBS-022
- Domaine : Données / confidentialité (minimisation)
- Sévérité : MOYEN — Confiance : CONFIRMÉ
- Localisation : fetch_ademe_opendata.mjs:24 (regex PRIVE) ; dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl (versionné, poussé sur le remote) ; dpe_reels/README.md (« Les champs identifiant le logement (adresse, coordonnées…) sont retirés par le script »)
- Constat : la regex ne filtre pas `_geopoint` : 186 lignes sur 200 du fichier versionné contiennent des coordonnées GPS à ~1e-8 degré (ex. « 47.21315401117052,-1.576916063 »), plus `numero_dpe`, `nom_commune_ban`.
  Mêmes champs dans refs/ademe_*.jsonl (non versionnés).
- Impact : contradiction avec la politique écrite du projet ; localisation à l'adresse de 186 logements dans l'historique Git. Données publiques à la source (Licence Ouverte), mais le projet affirme les retirer.
- Recommandation : ajouter `_geopoint` (et `_i`, `_id`, `_rand`, `_score`) au filtre ; régénérer/nettoyer le fichier ; décider s'il faut réécrire l'historique (décision humaine).
- Statut : ouvert

## OBS-023
- Domaine : Reproductibilité de la validation
- Sévérité : FAIBLE — Confiance : À VÉRIFIER
- Localisation : fetch_ademe_opendata.mjs:15 (`sort=_rand`) vs CLAUDE.md et validation/README.md (« l'ordre de l'API est stable »)
- Constat : l'échantillon est tiré avec `sort=_rand` ; la stabilité de cet ordre côté data-fair n'est pas documentée dans le dépôt. Le fichier hors échantillon (1000 lignes) est dans refs/ (ignoré) :
  validation/ademe_hors_echantillon.json (chiffres du pied de page) n'est pas régénérable depuis le dépôt seul et n'est pas recalculé par `npm run validate`.
- Recommandation : versionner la liste des numero_dpe de l'échantillon hors échantillon (sans données) et recalculer ces chiffres dans validate.
- Statut : à vérifier

## OBS-024
- Domaine : Git / hygiène
- Sévérité : INFORMATION — Confiance : CONFIRMÉ
- Constat : 47 commits, tous le 2026-10-20 entre 13:20 et 21:02, un seul auteur. dist/ (bundle ~2,2 Mo) a été versionné jusqu'à T-0027 (git log -- dist) : .git = 24 Mo.
  Pas de secret trouvé (git log -p | grep password/token/secret : seules occurrences dans le bundle minifié). gitea.txt ignoré, jamais commité. URL du remote sans identifiants.
  Commits hors ticket : 4a7236c (mise en page), afee36c (backlog). 35 tickets en ~8 h : rythme qui laisse peu de place à la vérification approfondie (constat, pas un défaut).
- Statut : info

## OBS-025
- Domaine : Respect du cadre (tickets)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ
- Localisation : tickets/BACKLOG.md
- Constat : T-0029, T-0030, T-0032, T-0033, T-0034, T-0035 sont DONE dans leurs fichiers mais absents de BACKLOG.md (grep = 0), alors que tickets/README.md impose la mise à jour de l'index à chaque changement de statut.
  La section « Terminé » s'arrête à T-0028 (427 tests) alors que « Reprise » annonce 469 tests.
- Statut : ouvert

## Résultats d'exécution supplémentaires
- `npm run validate` (copie) : A n=102, ±10 % 92, même classe 76, une classe 100, biais 0,4 % ; mode simple ADEME 130/200, ±20 % 69 (53 %), une étiquette 111 (85 %) -> conforme aux baselines.
- Couverture (node --experimental-test-coverage, copie) : src/ 100 % lignes, branches builder 84,1 %, maison3d 72,3 %, deperditions 79,2 %, total 90,15 % ; le JS inline de app/app.html (~770 lignes) n'est PAS mesuré ; roundtrip_lib.mjs non mesuré (pas importé par les tests).
- Performance : compute() moyen 1,4 ms (50 itérations, maison simple, Node 24) -> fourchette de 300 combinaisons ≈ 0,4 s + rendu. Pas de problème mesuré côté calcul.

## Mises à jour de statut (contrôle final)
- OBS-004 : précisé -> branche MORTE : ni toEngine (form.mjs:131) ni dpeToState (roundtrip_lib.mjs, portes) ni les tests (grep builder.test « portes…largeur » = 0) ne fournissent largeur/hauteur de porte. Le défaut Number() est latent. Sévérité FAIBLE, CONFIRMÉ.
- OBS-005 : CONFIRMÉ par exécution -> fusionné dans OBS-019.
- OBS-006 : CONFIRMÉ par exécution -> fusionné dans OBS-020.
- OBS-010 : seuils A-F : un test croise seuilsClasses et le classement du moteur (test/etiquettes.test.mjs:36-37) -> risque de dérive couvert. Reste la triple écriture de « pire étiquette » : FAIBLE.
- OBS-002 : fusionné dans OBS-021.
- OBS-018 : 34 appels `attendre(` à délais fixes dans test/ui_*.test.mjs (grep).

## OBS-026
- Domaine : Tests (bombe à retardement)
- Sévérité : MOYEN — Confiance : CONFIRMÉ (lecture)
- Localisation : test/ui_reglementation.test.mjs:35-36 ; app/app.html:645 (date réelle)
- Constat : le test exige « Depuis le 1er janvier 2026 … (en vigueur) » et « 2027 … (à venir) » avec l'horloge réelle -> échouera à partir du 01/01/2027 (00:00 UTC).
  `npm run deploy` lance npm test -> déploiement bloqué ce jour-là, précisément quand il faudra livrer la bascule 1,7 (OBS-021).
- Recommandation : date injectable (paramètre/URL/horloge) et tests à dates figées avant/après chaque jalon.
- Statut : ouvert

## OBS-027
- Domaine : Qualité / outillage (scripts de diagnostic cassés)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ (exécution : scratchpad/scripts/imports.mjs)
- Localisation : scratch_debug/dbg.mjs, dbg_agg.mjs, dbg_rt.mjs, dbg_rt2.mjs, dbg_rt3.mjs (`import … from './src/…'`, `'./roundtrip_lib.mjs'` relatifs au dossier scratch_debug/)
- Constat : 9 imports relatifs sur 100 ne se résolvent pas ; 51 scripts « jetables » versionnés (1 308 lignes), 43 dépendent de src/ ou roundtrip_lib sans être testés.
- Recommandation : supprimer les scripts dont l'analyse est consignée dans un ticket, ou les marquer « non maintenus » ; ne garder que ceux cités par un ticket ouvert.
- Statut : ouvert

## OBS-028
- Domaine : Robustesse / performance (boucle non bornée)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ (lecture), non exécuté
- Localisation : src/maison3d.mjs:66-81 (`for (let k = 0; k < nb; k++)` avec nb = Number(b.nombre)) ; validate() ne borne pas `nombre`
- Constat : un nombre de fenêtres saisi ou importé très grand (ex. 10^8) crée autant de faces 3D et bloque l'onglet (persist accepte tout nombre fini).
- Recommandation : borner `nombre` dans validate() et à l'import (cohérent avec MAX_FENETRES = 30 du mode simple).
- Statut : ouvert

## OBS-029
- Domaine : Sécurité / conformité (tiers)
- Sévérité : FAIBLE — Confiance : CONFIRMÉ (lecture)
- Localisation : app/app.html:3-5 (Google Fonts) ; package_deploy.mjs (LISEZMOI le mentionne) ; absence de Content-Security-Policy
- Constat : seule requête externe = Google Fonts (IP du visiteur transmise à Google ; sujet RGPD connu en UE). Pas de CSP (application inline mono-fichier : CSP par hash possible).
  Le README affirme « la saisie reste dans le navigateur » : vrai (grep fetch(|XMLHttpRequest|sendBeacon|WebSocket dans app/app.html = 0).
- Recommandation : polices auto-hébergées (embarquées) ou pile système ; CSP par en-tête serveur documentée dans LISEZMOI.
- Statut : ouvert

## OBS-030
- Domaine : Dépendances / bundle
- Sévérité : INFORMATION — Confiance : CONFIRMÉ (esbuild --metafile vers scratchpad)
- Constat : bundle 2 206 683 octets dont @open3cl/engine 2 029 Ko (tv.js 1 833 Ko de tables, enums.js 54 Ko), src 55 Ko, fast-xml-parser + dépendances ≈ 60 Ko (inutile au navigateur : l'UI ne lit pas de XML).
  npm audit : 0 vulnérabilité. @open3cl/engine épinglé à 1.9.0 (dist-tag latest = 1.9.0 via npm view ; `npm outdated` affichait « Latest 1.7.0 » : cache npm local, problème d'environnement).
  Dépendances runtime du moteur : dioma, fast-xml-parser, lodash-es, winston (winston absent du bundle navigateur d'après le metafile).
- Statut : info
