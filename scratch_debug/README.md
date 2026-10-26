# scratch_debug

Scripts de diagnostic **jetables**, gardés parce que les tickets citent leurs mesures. Ils ne font pas partie de l'application ni de `npm test`.

- Lancer depuis la racine du dépôt : `node scratch_debug/<script>.mjs [arguments]` (les imports sont relatifs à ce dossier : `../src/…`).
- Beaucoup lisent des fichiers non versionnés : fixtures Open3CL (`refs/open3cl-engine/test/fixtures`), échantillons ADEME (`refs/*.jsonl`, voir `validation/README.md`).
- Un script qui ne sert plus se supprime : l'historique Git et le ticket qui le cite gardent la trace.
- Cet index est généré : `node tools/indexer_scratch.mjs`. `test/scratch_imports.test.mjs` vérifie que les imports relatifs résolvent et que chaque script est indexé.

| Script | Rôle (première ligne de commentaire) | Tickets |
|---|---|---|
| `ablation_formulaire.mjs` | Quelle entrée « hors formulaire » coûte combien de précision ? (variante A moins une seule clé à la fois) | — |
| `ademe_biais.mjs` | (sans commentaire) | — |
| `ademe_comble.mjs` | Biais du mode simple selon le type de combles (perdus / aménagés). | T-0028 |
| `ademe_ponts.mjs` | (sans commentaire) | T-0023 |
| `ademe_ponts2.mjs` | (sans commentaire) | T-0023 |
| `ademe_postes.mjs` | Écart par poste de déperdition entre notre mode simple et l'ADEME (médiane des rapports), global et par groupe. | T-0018 |
| `altitude_zones.mjs` | Combinaisons zone climatique x classe d'altitude que le moteur sait calculer. | T-0021 |
| `aux_ventilation.mjs` | T-0065 : auxiliaires (ventilation, génération, distribution) du DPE d'origine contre ceux de l'outil (variante C), sur les XML de l'observatoire. | T-0065 |
| `bandes_qualite.mjs` | T-0069 : à quelle « qualité d'isolation » ADEME correspond chaque réponse du mode simple ? (seuils officiels de documentation_open_data_ademe.md) | T-0069 |
| `bilan_consolidation.mjs` | T-0071 : rejeu des DPE de la liste de consolidation, par groupe (A contrôle aléatoire, B générateurs rares, C configurations exclues). | T-0071 |
| `bisect_keys.mjs` | Quels champs de donnee_intermediaire le moteur lit-il comme des entrées ? | — |
| `calib_periode.mjs` | T-0067 : fourchette calibrée par scénario x période (quantiles de EP ADEME / centre) : couverture par segment sur l'ensemble de contrôle. | — |
| `candidats_periode.mjs` | Répartition des qualités d'isolation de l'ADEME par période de construction : base des valeurs candidates quand l'utilisateur répond « je ne sais pas  | — |
| `cfg_complexes.mjs` | Configurations de chauffage et d'eau chaude écartées de la validation : que contiennent-elles ? (T-0062) | T-0062 |
| `check_fixture.mjs` | Compare le moteur Open3CL avec la sortie d'un DPE ADEME réel (XML). | — |
| `checkbox_effets.mjs` | T-0032 : effet de chaque case à cocher sur le calcul (EP kWh/m²/an), de part et d'autre. | T-0032 |
| `checkbox_effets2.mjs` | (sans commentaire) | — |
| `checkbox_effets3.mjs` | (sans commentaire) | — |
| `cles_roundtrip.mjs` | états du formulaire variés | T-0044 |
| `coherence_etiquettes.mjs` | T-0029 : l'étiquette affichée par l'interface (seuils fixes, comparaison <=) est-elle celle du moteur (seuils par surface et altitude, comparaison <)  | — |
| `convention_mesure.mjs` | T-0072 : les dimensions des DPE réels sont-elles prises à l'intérieur ou à l'extérieur des murs ? | T-0072 |
| `defis_bilan.mjs` | T-0064 : bilan par catégorie de défi (dpe_reels/xml_ademe/A_TELECHARGER_defis.txt) sur le rapport du rejeu (variante C). | T-0064 |
| `diff_tables_moteur.mjs` | T-0071 : tables de valeurs du moteur Open3CL 1.9.0 (tv.js) contre les tables officielles du dépôt observatoire-dpe (DPE 2.7). | T-0071 |
| `dpe_2187.mjs` | T-0020 : comparaison poste par poste du DPE d'origine et de notre calcul. | T-0020 |
| `dump_deperd.mjs` | (sans commentaire) | — |
| `dump_textes.mjs` | Texte visible de l'interface (mode simple puis avancé, avec fourchette et sections ouvertes) pour relecture des déclarations. | — |
| `enums_2_7.mjs` | T-0069 : écarts entre les énumérations du moteur Open3CL 1.9.0 (DPE 2.6) et celles du dépôt officiel de l'observatoire (DPE 2.7, 2026-10-16). | T-0069 |
| `enums_ids.mjs` | (sans commentaire) | T-0056 |
| `err_summary.mjs` | (sans commentaire) | — |
| `erreur_moteur.mjs` | T-0064 : message d'erreur du moteur pour un XML de l'observatoire (run() de roundtrip_lib l'avale). | — |
| `etat_utilisateur.mjs` | Calcule un export JSON de l'application (argument) et liste les ponts thermiques par mur : vérifie qu'un mur donnant sur un local non chauffé en a. | — |
| `export_xml_essai.mjs` | T-0068 : essai de l'export XML : écrit les fichiers, affiche les éléments obligatoires absents et le résultat de la relecture par le moteur. | — |
| `exports_inutilises.mjs` | Exports de src/ référencés nulle part ailleurs (hors engine-entry.mjs, qui ré-exporte tout pour le navigateur) et jamais utilisés en interne. | T-0027 |
| `ext_fioul.mjs` | T-0064 : le biais du fioul vient-il de l'énergie ou de l'étiquette (sélection) ? biais médian par énergie x étiquette de référence. | T-0064 |
| `ext_segments.mjs` | T-0064 : biais et dispersion du mode simple par segment, sur l'échantillon étendu (refs/ademe_extension.jsonl + scratch_debug/ext_detail.json). | T-0064 |
| `fenetres_nord.mjs` | (sans commentaire) | — |
| `fenetres_reelles.mjs` | T-0068 : les hypothèses de fenêtres du mode simple (1,2 x 1,2 m, part vitrée / surface habitable) correspondent-elles aux DPE réels ? | T-0066 |
| `fiabilite_maison.mjs` | Fiabilité d'un DPE (sauvegarde .json de l'appli) face aux DPE de l'ADEME de même type : où il se situe parmi des maisons comparables (open data), | T-0075 |
| `fiabilite_rejeu_liste.mjs` | Précision du rejeu (variante C) sur une liste de DPE téléchargés (A_TELECHARGER_*.txt) et sur les maisons de même type du corpus. | T-0075 |
| `fourchette_aveugle.mjs` | Un utilisateur qui répond « je ne sais pas » aux trois questions d'isolation : résultat central et fourchette automatique face à l'EP de l'ADEME (T-00 | — |
| `fuzz_viz.mjs` | (sans commentaire) | — |
| `gen_pn.mjs` | T-0071 : pn, qp0, rpn, rpint calculés pour une chaudière (outil) contre le DPE d'origine. | — |
| `generateurs_ecart.mjs` | T-0071 : pour des DPE dont les déperditions sont reproduites mais pas la consommation de chauffage, compare le générateur et les rendements (DPE d'ori | — |
| `generique_calcul.mjs` | Calcule un DPE réel à générateur « générique » avec nos entrées et affiche les messages du moteur (T-0062). GENERIQUE=1 pour ne pas l'exclure. | — |
| `generique_cas.mjs` | Générateurs « génériques » (ids 113-119, 142) dans les DPE réels : données saisies et valeurs retenues (T-0062). | — |
| `generique_tv.mjs` | Pour les générateurs « génériques » (113-119, 142 ; ECS 78-84, 119), quelle ligne de table (tv_generateur_combustion_id) les DPE réels retiennent-ils  | — |
| `iso_types.mjs` | (sans commentaire) | — |
| `liste_ciblee.mjs` | T-0064 : DPE ciblés sur les points faibles mesurés (H3 ancienne, grandes maisons, solaire thermique), hors XML déjà téléchargés. | — |
| `liste_consolidation.mjs` | T-0071 : nouvelle liste de DPE à télécharger pour consolider l'outil (hors XML déjà présents). | T-0071 |
| `liste_defis.mjs` | T-0064 : DPE « à challenger » = cas difficiles pour l'outil, hors XML déjà téléchargés. | — |
| `liste_maison_similaire.mjs` | Liste de DPE de l'ADEME à télécharger (XML) pour rejouer des maisons qui ressemblent à celle de l'utilisateur : maison ancienne en pierre, 2 niveaux,  | T-0075 |
| `p_ex.mjs` | (sans commentaire) | — |
| `parois_ecart.mjs` | T-0071 : paroi par paroi, U et surface du DPE d'origine contre l'outil (variante A), pour comprendre un écart de déperditions. | — |
| `periodes.mjs` | (sans commentaire) | — |
| `plancher_diff.mjs` | (sans commentaire) | — |
| `plancher_incoh.mjs` | (sans commentaire) | — |
| `plancher_incoh2.mjs` | (sans commentaire) | — |
| `ponts_analyse.mjs` | T-0066 : ponts thermiques du formulaire (générés depuis la géométrie) contre ceux des DPE réels, par type de liaison. | T-0066 |
| `ponts_diag.mjs` | Diagnostic T-0017 : ponts thermiques du DPE d'origine vs ceux générés par le builder, par type de liaison. | T-0017 |
| `ponts_par_adjacence.mjs` | Les ponts thermiques sont-ils déclarés sur les murs qui donnent sur un local non chauffé (adjacence ≠ extérieur) dans les DPE réels ? | T-0058 |
| `ponts_refs_cas.mjs` | Références des ponts thermiques d'un DPE XML comparées à celles des murs et planchers (T-0060). | — |
| `ponts_rules.mjs` | T-0017 : quelles liaisons plancher/mur le DPE réel déclare-t-il, selon le type de plancher et d'isolation du mur ? | T-0017 |
| `ponts_rules2.mjs` | T-0017 : probabilité qu'une liaison plancher/mur soit déclarée, selon la lourdeur du plancher et l'adjacence. | T-0017 |
| `ponts_variante_d.mjs` | Variante D : la liste des ponts du DPE saisie dans le formulaire redonne-t-elle les déperditions de ponts du DPE ? (T-0060) | — |
| `ratio_baies.mjs` | (sans commentaire) | — |
| `renov_coherence.mjs` | Contrôles de cohérence d'un DPE XML (export de l'outil) : géométrie, déperditions, ratios, comparaison à l'échantillon de DPE réels. | — |
| `renov_etat.mjs` | Affiche l'état builder d'un DPE XML et son résultat (EP, étiquette) : base des scénarios de rénovation. | — |
| `renov_json_tests.mjs` | Sensibilité de la saisie d'une sauvegarde .json de l'appli à quelques choix de description (combles, doublage, plancher…). | — |
| `renov_lire.mjs` | Lecture synthétique d'un DPE XML (export de l'outil) : parois, baies, chauffage, ECS, résultat. | — |
| `renov_pdf.mjs` | Reconstitue la saisie du formulaire d'une maison à partir de son export XML, déclinée en variantes de chauffage, et écrit les sauvegardes JSON | T-0074 |
| `renov_scenarios.mjs` | Scénarios de rénovation chiffrés avec le moteur sur un DPE XML (export de l'outil), pour chercher le gain d'une étiquette au moindre coût. | — |
| `renov_sensibilite.mjs` | Sensibilité du résultat d'un DPE XML (export de l'outil) aux hypothèses les plus incertaines. | — |
| `sans_plancher.mjs` | T-0064 : que fait l'outil pour une maison sans plancher bas (cas rencontré dans un XML de l'observatoire) ? | T-0064 |
| `sensibilite.mjs` | T-0008 : sensibilité de l'EP (kWh/m²/an) de la maison d'exemple à chaque champ du formulaire (un champ à la fois). | T-0008 |
| `surface_opaque_cas.mjs` | Détail d'un DPE : surface totale / opaque de chaque mur et ouvertures qui lui sont rattachées (T-0059). | T-0059 |
| `surface_opaque_ecart.mjs` | Écart entre la surface opaque d'un mur recalculée par l'outil (surface totale - ouvertures saisies) et celle du DPE d'origine. | T-0059 |
| `surface_plancher.mjs` | T-0073 : surface du plancher bas et de la toiture déclarées dans les DPE réels, rapportées à la surface habitable, selon le nombre de niveaux. | T-0073 |
| `temps_compute.mjs` | (sans commentaire) | — |
| `test_four.mjs` | Quels champs de donnee_intermediaire le moteur lit-il comme des entrées ? | — |
| `valeurs_obligatoires.mjs` | T-0068 : valeurs prises dans les DPE réels par les éléments obligatoires du modèle que l'export ne renseigne pas encore. | — |
| `ventilation_post2012.mjs` | T-0065 : valeur de ventilation_post_2012 dans les DPE réels selon le type de ventilation et l'année de construction. | T-0065 |
| `vitesse_aveugle.mjs` | T-0067 : temps de calcul de l'évaluation « je ne sais pas » (centre + fourchette automatique) par maison. | — |
| `xml_ademe_analyse.mjs` | T-0064 : analyse du rejeu des 40 XML de l'observatoire ADEME (scratch_debug/xml_ademe_rapport.json) par groupe énergie. | T-0064 |
| `xml_ademe_ecarts.mjs` | T-0064 : où se situe l'écart (chauffage, ECS, éclairage, auxiliaires, refroidissement) pour les XML de l'observatoire mal reproduits (variante C). | T-0064 |
| `xml_adjacences.mjs` | (sans commentaire) | — |
| `xml_bois.mjs` | écart des maisons au bois vs autres (variante A de la baseline) | — |
| `xml_bouilleur.mjs` | (sans commentaire) | — |
| `xml_caracs.mjs` | (sans commentaire) | — |
| `xml_cfgch.mjs` | (sans commentaire) | T-0026 |
| `xml_clim.mjs` | (sans commentaire) | — |
| `xml_ecs.mjs` | (sans commentaire) | — |
| `xml_ets.mjs` | (sans commentaire) | — |
| `xml_generiques.mjs` | (sans commentaire) | — |
| `xml_masques.mjs` | (sans commentaire) | — |
| `xml_pi.mjs` | T-0023 : liaisons plancher intermédiaire / mur (type 2) et refend / mur (type 4) selon le nombre de niveaux. | — |
| `xml_pose_iso.mjs` | T-0023 : pose des fenêtres et valeur de k des liaisons menuiserie / mur selon l'isolation des murs, sur les DPE reproductibles. | — |
| `xml_poses.mjs` | (sans commentaire) | — |
| `xml_pv.mjs` | (sans commentaire) | T-0005 |
| `xml_pv2.mjs` | même calcul directement sur la structure d'origine du XML (sans notre builder) | T-0005 |
| `xml_structure.mjs` | T-0068 : structure des XML ADEME réels (fréquence de chaque chemin) comparée à celle d'un DPE calculé par l'outil. | — |
| `xml_usaisi.mjs` | (sans commentaire) | — |
