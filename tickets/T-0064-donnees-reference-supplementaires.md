# T-0064 — Plus de données de référence : échantillon ADEME étendu (5000 maisons)

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-21 (« plus de données à analyser »)
- **Dépendances :** T-0061, T-0063

## Contexte / pourquoi
Les 130 DPE XML (fixtures Open3CL) sont la seule source de validation du mode avancé ; l'open data ADEME sert au mode simple (1000 maisons hors calibration).

## Critères d'acceptation
- Chercher d'autres sources de DPE détaillés ; sinon agrandir l'échantillon open data sans recouvrement avec calibration et jeu hors calibration.
- Mesurer et analyser le mode simple par segment ; documenter ce qui est exploitable.

## Journal
- 2026-10-21 : exploration des sources, outil `tools/ademe_extension.mjs`, analyse par segment.

## Décisions / tests / problèmes
- **Sources XML** : l'observatoire ADEME (XML par numéro) est derrière un défi Cloudflare (HTTP 403) : protection anti-bot **non contournée**, aucun XML récupéré par ce site. L'API open data `dpe03existant` est accessible mais ne décrit pas les parois une à une : elle ne permet pas de rejouer le mode avancé. Aucune autre source XML locale que `refs/open3cl-engine/test/fixtures`.
- **Échantillon étendu** : `node tools/ademe_extension.mjs [n] [ignorer]` prend les lignes 2000 à 6999 de l'ordre `sort=_rand` (aucun recouvrement avec calibration 0-199 et hors calibration 1000-1999) ; données minimisées (comme `tools/minimiser_ademe.mjs`) dans `refs/ademe_extension.jsonl` (non versionné) ; numéros versionnés dans `validation/ademe_extension_ids.json`.
- **Résultats** (5000 maisons, 4511 convertibles ; `node validation/ademe_run.mjs refs/ademe_extension.jsonl`) : EP ±10 % 32 %, ±20 % 60 %, même étiquette 47 %, à une étiquette près 89 %, biais médian −5,1 % ; fourchette (murs + toiture incertains) contient la valeur ADEME dans 54 % (±0), 74 % (±10 %), 87 % (±20 %). Cohérent avec les 893 maisons du jeu hors calibration : pas de sur-ajustement.
- **Analyse par segment** (`scratch_debug/ext_segments.mjs`, `ext_fioul.mjs`) : le biais n'est pas propre à une énergie ou un générateur. Au fioul (−20 %) comme au gaz ancien, il suit l'**étiquette de référence** : A +14 %, C +4 %, D −3 %, F −21 %, G −28 % ; à étiquette égale, fioul, gaz et électricité sont proches (F : −23 / −26 / −8). C'est une régression vers la moyenne : le mode simple traduit une qualité d'isolation en valeur typique, donc rate les maisons très mauvaises (ou très bonnes). Pas de défaut de conversion à corriger ; le gain viendrait de réponses plus précises (épaisseurs, ponts), pas d'un recalage global.
- Segments les moins bien reproduits : maisons ≥ 130 m² (biais −12,7 %), avant 1974 (−10,7 % pour 1948-1974), zone H3 (−11,6 %).
- Pistes : calibrage de la fourchette par segment (largeur plus grande pour les étiquettes extrêmes) ; vérifier que `npm run validate:hors-echantillon` reste la référence chiffrée publiée (non modifiée ici).
- **40 XML de l'observatoire (2026-10-21)** : téléchargés à la main par le porteur (`dpe_reels/xml_ademe/`, ignorés par git : adresses), 37 rejouables. Liste : `tools/choisir_dpe_a_telecharger.mjs` ; rangement : `tools/ranger_telechargements.mjs`. Un script de téléchargement automatisé n'a pas été retenu (accès automatisé refusé par les permissions de l'outil, conditions du site non vérifiées).
- **Défaut trouvé et corrigé** : `roundtrip.mjs` comparait toujours le moteur au coefficient d'électricité 2,3 ; les DPE établis depuis le 01/01/2026 sont exprimés à 1,9 (EP et étiquette de `ep_conso_5_usages_m2` / `classe_bilan_dpe`). Effet : biais artificiel de +15 à +20 % sur l'électricité et les PAC (+14 % médian). Le rejeu choisit désormais le coefficient selon la date d'établissement du DPE d'origine. Baselines des 130 fixtures inchangées (`npm run validate` conforme).
- **Résultats après correction** (37 maisons 2026, `node roundtrip.mjs dpe_reels/xml_ademe`) : variante C EP ±5 % 20, ±10 % 31, ±20 % 36 sur 37, même étiquette 27, à une près 37, biais médian −1,3 % ; variante A ±10 % 30/37, biais +1,0 %. Cohérent avec les 105 fixtures (précision du même ordre) : le moteur 1.9.0 reproduit aussi les DPE de 2026 (logiciel LICIEL, moteur BBS_Slama_2025.11.1.0), sans biais par énergie (gaz −3 %, élec −2 %, fioul +3 %, PAC −1 %, bois +4 %). Analyse : `scratch_debug/xml_ademe_analyse.mjs`.
- Non intégré à `npm run validate` (corpus non versionné) ; à rejouer à la main.
