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
