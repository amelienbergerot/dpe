# Validation sur DPE réels

`npm run validate` rejoue les 299 DPE ADEME des fixtures Open3CL (maisons uniquement : 130, dont 105 reproductibles par le formulaire),
reconstruit l'état de formulaire, recalcule avec notre builder + le moteur, et compare à `baseline.json`.

- Fixtures : `git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine` (dossier ignoré par git, licence MIT) ou variable `OPEN3CL_FIXTURES`.
- Variante D = variante C avec la **liste des ponts thermiques du DPE** (liaisons, éléments, longueurs, valeurs k) saisie dans la section « Ponts thermiques » du formulaire (T-0060) : ce qu'obtient un utilisateur qui dispose du détail des ponts (étude thermique, DPE existant). Variante A = ponts thermiques générés depuis la géométrie, avec **toutes** les entrées du DPE d'origine (certaines n'existent pas dans le formulaire : masques, dormant, retour d'isolation, U0, surfaces opaques exactes…) ; variante B = ponts repris du DPE (isole les erreurs de conversion hors géométrie) ; **variante C = comme A, limitée aux entrées que le formulaire peut produire** (`projeterSurFormulaire`, liste des clés dans `roundtrip_lib.mjs`, mesurée par `scratch_debug/cles_roundtrip.mjs`) : c'est la précision que l'interface peut réellement atteindre (audit T-0044).
- Seuils d'échec (variante A, voir `compare.mjs`) : EP ±10 % ou classes en baisse de plus de 1 maison, biais médian qui dérive de plus de 1,5 pt, une maison dont l'écart dérive de plus de 10 pts, moins de maisons reproductibles, une erreur de calcul de plus.
- `npm run validate:update` remplace la baseline (à faire dans le commit du ticket qui améliore le résultat).

## Résultat de référence (2026-10-21, moteur 1.9.0)
| | EP ±5 % | ±10 % | ±20 % | même classe | à une classe près | biais médian |
|--|--|--|--|--|--|--|
| A (toutes les entrées du DPE) | 77/105 | 94/105 | 104/105 | 76/105 | 103/105 | +0,2 % |
| B (ponts du DPE) | 86/105 | 100/105 | 104/105 | 76/105 | 103/105 | 0,0 % |
| **C (entrées du formulaire)** | 70/105 | **95/105** | 103/105 | 76/105 | 104/105 | +0,9 % |
| **D (C + liste exacte des ponts du DPE saisie)** | 79/105 | **99/105** | 103/105 | 76/105 | 104/105 | +0,6 % |

À retenir : la précision que l'interface peut atteindre est celle de C (95/105 à ±10 %, 70/105 à ±5 %), pas de A. Ablation (`scratch_debug/ablation_formulaire.mjs`) : l'écart A → C vient surtout de la surface opaque exacte des murs (mesuré à l'époque : 92 → 82) puis de l'année de construction approchée par la période ; les masques, dormants et retours d'isolation pèsent peu.

## Écarts résiduels
Avant T-0017 (liaison plancher haut / mur générée pour chaque mur), A faisait 34/50 à ±5 %, 46/50 à ±10 %, biais +1,8 %. Après T-0017 : 49/50 à ±10 %, le dernier écart (2187E0982013C, +25 %) venait de l'enduit isolant sur mur ancien (T-0020) : corrigé, plus aucune maison au-delà de 10 %. Le drapeau `paroi_ancienne` des XML est résolu par maison (appliqué ou non selon la déperdition des murs du DPE, voir `resoudreEnduit` dans `roundtrip.mjs`).

## Couverture des fourchettes (T-0009)
`node validation/couverture.mjs` : pour chaque maison reproductible, l'isolation des murs est déclarée incertaine (non isolé, 6 cm, 12 cm, selon l'année) ; on regarde si l'EP réel du DPE tombe dans la fourchette calculée. Résultat (2026-10-20) : 29/50 sans marge, **47/50 avec ±5 %** (marge propre du modèle), 50/50 avec ±10 %. Largeur médiane de la fourchette : 171 kWh/m²/an.

## Mode simple sur l'open data ADEME (T-0018)
`npm run validate` (partie 2) convertit les 200 maisons ADEME versionnées (`dpe_reels/ademe_opendata/`) en réponses du mode simple (`ademe.mjs`), calcule, et compare à `baseline_ademe.json`. `node validation/ademe_run.mjs <fichier.jsonl>` évalue un autre échantillon (`node fetch_ademe_opendata.mjs 2000` puis découper ; l'ordre de l'API est stable).

| Échantillon | Maisons | EP ±20 % | Même étiquette | À une étiquette près | Biais médian |
|---|---|---|---|---|---|
| 200 (calibration) | 183 | 52 % | 44 % | 87 % | −7,8 % |
| 1 000 hors échantillon (moteur 1.9.0, avec deuxième installation) | 893 | 59 % | 49 % | 89 % | −4,3 % |
| *(même échantillon sans les maisons à deux installations)* | 646 | 58 % | 49 % | 88 % | −3,2 % |
| *(même échantillon, moteur 1.7.0)* | 641 | 57 % | 47 % | 88 % | −4,5 % |

**Rejouer l'échantillon hors calibration** : `npm run validate:hors-echantillon` récupère par numéros (`validation/ademe_hors_echantillon_ids.json`, 1000 DPE) les maisons dans l'open data, recalcule le mode simple et compare au résultat publié (`ademe_hors_echantillon.json`, repris dans le pied de page de l'interface). L'ordre aléatoire de l'API (`sort=_rand`) est stable à requête identique (vérifié le 2026-10-20) mais de nouveaux DPE s'intercalent avec le temps : d'où le rejeu par identifiants. Un DPE ensuite remplacé ou retiré par l'ADEME serait compté comme introuvable. `-- --update` met à jour le résultat publié.

À retenir : le mode simple donne une estimation à ±20 % environ (étiquette exacte une fois sur deux, à une étiquette près 9 fois sur 10) ; le mode avancé est nécessaire pour la précision. Détail et analyse par poste : `tickets/T-0018-valider-mode-simple-ademe.md`.

## Maisons reproductibles : 50 -> 56
Le photovoltaïque (T-0005) et les productions d'eau chaude multiples (T-0003) retirent deux motifs d'exclusion du roundtrip : 56 maisons sur 130 sont maintenant rejouées, toutes à ±10 %. Restent exclus : chauffage en configuration complexe, caractéristiques de générateurs saisies, générateurs génériques, climatisation, vérandas, U saisis directement (voir les tickets T-0004, T-0006, T-0024).

## Maisons reproductibles : 56 -> 66
Les U saisis directement (portes, murs, planchers, toiture ; T-0006) ajoutent 10 maisons, toutes à ±10 %. Restent exclus : chauffage en configuration complexe (22), générateurs génériques (20), caractéristiques de générateurs saisies (15 + 15), climatisation (10), vérandas (6), ECS en configuration complexe (6).

## Maisons reproductibles : 66 -> 76
Les caractéristiques de générateurs saisies (puissance, SCOP / COP ; T-0004) ajoutent 10 maisons : 8 à ±10 %, 2 plus loin (2187E1039187C +20 %, 2287E1043883T +14 %) pour des écarts de géométrie (ponts thermiques, plancher bas, murs). Restent exclus : chauffage en configuration complexe (22), générateurs génériques (20), climatisation (10), vérandas (6), ECS en configuration complexe (6).

## Maisons reproductibles : 76 -> 89
Les installations de chauffage à plusieurs générateurs (appoint bois + salle de bain électrique, relève de PAC, relève de chaudière bois ; T-0026) ajoutent 13 maisons : 11 à ±10 %, 2 plus loin (2542E0238063B −18 %, 2595E0377407M −27 % : PAC hybride). Restent exclus : générateurs génériques (20), climatisation (10), vérandas (6), ECS en configuration complexe (6), chauffage complexe restant (7 : un générateur sur deux émetteurs, PAC hybrides à deux installations…).

## Maisons reproductibles : 89 -> 97
La climatisation (T-0024) ajoute 8 maisons : 6 à ±10 %, 2 à −16 % (2264E0573852T, 2287E0429850C) à cause d'une **anomalie du DPE de référence** (apport interne de froid 3,4 × 10⁶ et 1,8 × 10⁷ au lieu de ≈ 10⁴, donc un besoin de froid 25 à 30 fois trop fort). Restent exclus : générateurs génériques (20), vérandas (6), ECS en configuration complexe (6), chauffage complexe restant (7).

## Maisons reproductibles : 97 -> 102
Les vérandas et loggias fermées (T-0025) ajoutent 5 maisons : 3 à ±10 % environ, 2 à −21 / −22 % (écarts de ponts thermiques et de saisie des baies). Restent exclus : générateurs génériques (20), ECS en configuration complexe (6), chauffage complexe restant (7).

## Ponts thermiques des murs donnant sur un local non chauffé (T-0058)
Les DPE réels déclarent des ponts thermiques sur les murs qui donnent sur un garage, un cellier, un local non résidentiel, un sous-sol ou un local non accessible (liaison plancher bas / mur et menuiseries, à pleine valeur : `scratch_debug/ponts_par_adjacence.mjs`) ; le builder les ignorait (seuls les murs extérieurs en avaient). Seuls les murs contre un logement chauffé voisin (adjacence 22) n'en ont pas. Effet sur la validation : variante C 80 → 84 maisons à ±10 % (biais −3,1 → −2,3 %), variante A 92 → 90 (biais +0,4 → +1,3 %) : amélioration de ce que l'interface peut atteindre, léger recul quand on suppose en plus toutes les entrées du DPE (une maison passe de +10 % à +18 %, `2362E0595026C`).

## Surface opaque saisissable (T-0059)
La surface opaque exacte des murs coûtait ≈ 10 maisons à ±10 % entre la variante A et la variante C (les logiciels déclarent des surfaces nettes, pas « longueur × hauteur − ouvertures »). Le formulaire accepte maintenant une surface opaque par mur : la variante C la reprend (elle n'est plus retirée), ±5 % 47 → 63 maisons, ±10 % 84 → 89. **Ces chiffres supposent que l'utilisateur relève la surface opaque** ; sans la saisir, l'outil retombe sur « brut − ouvertures » (ancien résultat de la variante C : 84/102 à ±10 %).

## Ponts thermiques saisissables (T-0060)
Le formulaire permet de remplacer les ponts déduits de la géométrie par une liste saisie (liaison, mur, élément de l'autre côté, longueur, valeur k justifiée ou forfaitaire). Variante D : les 102 maisons rejouées avec la liste exacte des ponts de leur DPE — ±5 % **63 → 78**, ±10 % **89 → 96**, biais +2,1 → +1,2 % (`scratch_debug/ponts_variante_d.mjs` : 96 maisons sur 102 retrouvent la déperdition de ponts du DPE à 5 % près ; les 5 autres ont des ponts sans référence ni description exploitable). Avec les seules valeurs forfaitaires de k (sans reprendre les k du DPE), la liste exacte ne suffisait pas (±10 % : 83/102) : **la valeur k pèse autant que la longueur et le type de liaison**, d'où le champ k.

## Mode simple : deuxième installation de chauffage (T-0061)
Sur l'open data ADEME, 306 maisons sur 1000 (31 %) ont deux installations de chauffage (autre partie de la maison) : elles étaient hors du champ du mode simple. La question « Une partie de la maison est chauffée par une autre installation » (type, modèle, surface chauffée ; la première chauffe le reste) les couvre : **646 → 893 maisons convertibles sur 1000 (65 → 89 %)** sans dégrader la précision (±20 % 58 → 59 %, même étiquette 49 → 49 %, à une étiquette près 88 → 89 %, biais −3,2 → −4,3 %). Restent exclues : trois installations, second générateur d'une installation (hors bois en appoint), générateurs non proposés. Les chiffres du pied de page (`validation/ademe_hors_echantillon.json`) portent désormais sur ces 893 maisons.

## Maisons reproductibles : 102 → 105 ; ce qui reste exclu (T-0062)
Les installations d'eau chaude de configuration « deux systèmes d'ECS dans une maison » (cfg 3, chaque système étant simple) sont acceptées par la validation : 3 maisons de plus, dont 2 à ±10 % (les chiffres ci-dessus portent sur 105 maisons ; les mesures des sections datées précédentes restent celles de leur époque). **Restent exclues (25 maisons sur 130)** :
- **générateurs « génériques »** (20 maisons ; ids 113-119 et 142 en chauffage, 78-84 et 119 en eau chaude : « autre système à combustion gaz / fioul / bois… », « réseau de chaleur non répertorié »). Le moteur n'a aucune ligne de table pour ces systèmes : les logiciels renseignent une ligne d'emprunt (toujours la même, sans lien avec le système) et un rendement propre. Forcés dans la validation, 17 maisons ajoutées ne donnent que 3 résultats à ±10 % (6 à ±20 %), avec des consommations nulles pour les systèmes sans ligne de table : **non reproductible sans les données du logiciel d'origine**. Dans l'open data ADEME, un générateur non proposé ne concerne que 0,5 % des maisons : ils sont donc volontairement absents des listes de l'interface (choisir le système connu le plus proche).
- **chauffage en configuration complexe** (7) : un générateur alimentant deux types d'émetteurs (radiateurs et plancher chauffant), ou deux générateurs sur les mêmes émetteurs : le formulaire décrit un type d'émetteurs par installation (3 % des maisons).
- **eau chaude avec chauffage solaire** (2) : solaire thermique non géré (≈ 2 % des maisons).
- **PAC hybrides** : non proposées (ids 143-170 du moteur, absentes des DPE de test) ; 0,5 % des maisons de l'open data.

## Mode simple : « je ne sais pas » et fourchette automatique (T-0063)
Un utilisateur qui répond « je ne sais pas » aux trois questions d'isolation (murs, toiture, plancher bas) obtient un résultat central moins précis que celui des réponses exactes déduites de l'ADEME : sur 893 maisons, **±20 % 46 % (59 % avec les bonnes réponses), même étiquette 39 % (49 %), à une étiquette près 82 % (89 %)**. La fourchette automatique (`src/hypotheses.mjs` : valeurs possibles selon la période de construction, d'après la répartition des qualités d'isolation de l'open data ADEME ; une qualité est retenue à partir de 20 % des maisons de la période) contient l'EP réel dans **59 % des cas** (72 % avec une marge de 10 %, 85 % avec 20 %) ; largeur médiane 81 % de la valeur centrale ; 58 maisons récentes n'ont aucune incertitude (isolation connue par la période). Seuil de 10 % : 73 % de couverture mais fourchette presque deux fois plus large (98 %) ; de 30 % : 57 %. La répartition est stable entre le corpus de calibration (200 maisons, qui a servi à la construire) et les 1000 autres. Mesure rejouée par `npm run validate:hors-echantillon` (section « Réponses « je ne sais pas » partout »), résultat publié dans `ademe_hors_echantillon.json` (`aveugle`), repris au pied de page de l'interface.

## Corpus complémentaire : XML de l'observatoire ADEME (T-0064)
612 DPE de 2026 téléchargés à la main (`dpe_reels/xml_ademe/`, non versionnés : adresses), dont 542 rejouables par le formulaire (variante C : ±10 % 465 maisons, soit 86 %, ±20 % 520 ; variante D : ±10 % 481 ; biais médian −1,6 %) : `node roundtrip.mjs dpe_reels/xml_ademe`. Même ordre de précision que les fixtures Open3CL (EP à ±10 % : environ 80 % avec les entrées du formulaire, environ 87 % avec les ponts du DPE saisis ; biais médian nul, pas de biais par énergie). Les écarts importants viennent des ponts thermiques. Le rejeu compare au coefficient d'électricité de la date du DPE (2,3 avant 2026, 1,9 ensuite). Détails : `tickets/T-0064-donnees-reference-supplementaires.md`.

## Corrections de la validation elle-même (T-0066, 2026-10-21)
Le rejeu des 402 XML de l'observatoire a montré que la variante C se mesurait mal sur deux points, tous deux des défauts de la **mesure**, pas de l'application :
- Géométrie : `dpeToState` donnait à chaque mur une « longueur développée » (surface totale / hauteur sous plafond), soit niveaux × la vraie longueur. Les ponts (plancher bas / mur, plancher intermédiaire / mur) étaient donc gonflés d'autant pour les maisons à étage. Un occupant saisit la longueur au sol et la hauteur totale : le rejeu fait de même (`hauteur = niveaux × hsp`).
- Réponses oubliées : « plancher intermédiaire lourd » et « longueur de refends » existent dans le formulaire mais n'étaient jamais renseignées par le rejeu ; elles sont déduites des liaisons 2 et 4 du DPE.
Effet : sur les 105 fixtures, C passe de 91 à 94 maisons à ±10 % et de 64 à 70 à ±5 % ; sur les 364 maisons de l'observatoire, de 294 à 315 (±10 %). Les correctifs du moteur d'application, eux, sont la ventilation (T-0065) et le coefficient d'électricité selon la date du DPE (T-0064).

## Fourchette calibrée du mode simple (T-0067)
`src/calibrage.mjs` (généré) donne, selon le nombre de réponses d'isolation « je ne sais pas », les facteurs bas / haut appliqués au résultat central. Ajusté sur 45 232 maisons de l'open data ADEME (lignes 7000+ de l'ordre aléatoire, sans recouvrement avec les autres échantillons) ; couverture de 80 % mesurée sur la moitié non utilisée, et **79 % sur les 893 maisons du jeu hors calibration** (contre 54 % pour l'ancienne fourchette). Reproduire : `node tools/fetch_ademe_gros.mjs`, `validation/calibrage_collecte.mjs <entrée> <sortie> <shard> <nShards>`, puis `node validation/calibrage_analyse.mjs --module=src/calibrage.mjs`.

T-0071 : la conversion d'un DPE vers le formulaire ignorait la période d'isolation renseignée avec la méthode « isolation inconnue » (2) ou « année de construction » (8) ; elle est maintenant rendue par la réponse « isolé, année d'isolation connue » du formulaire. Contrôle indépendant (100 maisons tirées au sort, jamais utilisées pour ajuster l'outil) : variante C ±10 % 83/94, ±20 % 93/94, étiquette exacte 74/94, à une étiquette près 94/94.
