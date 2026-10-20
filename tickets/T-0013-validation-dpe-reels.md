# T-0013 — Éprouver l'outil sur des DPE réels (non-régression chiffrée)

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** T-0012 (souhaitable)

## Contexte / pourquoi
Exigence : l'outil doit être éprouvé face à des DPE réels. État actuel : 50 maisons reproductibles sur 130, EP ±10 % : 46/50, même étiquette 39/50. Les cas exclus relèvent de T-0003 à T-0006.

## Approche envisagée
Automatiser `roundtrip.mjs` + `validate_maisons.mjs` en un rapport unique (JSON + tableau) comparé à une baseline versionnée (`validation/baseline.json`) ; échec si régression au-delà d'un seuil. Documenter l'obtention des fixtures Open3CL. Chercher d'autres DPE réels (licence/anonymisation). Analyser les 4 maisons hors ±10 %.

## Critères d'acceptation
- Comparaison des 200 DPE ADEME open data : **reportée au ticket T-0018** (ces données n'ont pas de géométrie : elles valident le mode simple, pas le builder).
- `npm run validate` produit le rapport et le compare à la baseline. ✔
- Seuils de régression documentés. ✔ (`validation/README.md`, `validation/compare.mjs`)
- Analyse écrite des écarts résiduels. ✔ (`validation/README.md`) ; correction : T-0017.

## Questions ouvertes
- Obtenir des XML complets supplémentaires (observatoire ADEME, par n° de DPE) : à faire par l'utilisateur si un compte est requis.

## Décision utilisateur (2026-10-20)
Oui, élargir le corpus. Dossier `dpe_reels/` créé (voir son README) ; 200 maisons ADEME open data (tabulaires, 2026) déjà déposées via `fetch_ademe_opendata.mjs`.

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
- 2026-10-20 : fixtures Open3CL clonées dans `refs/` (ignoré, MIT). Résultats reproduits à l'identique des chiffres de `CLAUDE.md` : A 46/50 à ±10 %, 39/50 même classe, 48/50 à une classe près, biais +1,8 %.
- `roundtrip.mjs --json=` produit le rapport ; `validation/run.mjs` compare à `validation/baseline.json` (`validation/compare.mjs`, 8 tests). Détection vérifiée par sabotage : vitrage forcé en simple -> 38/50, biais +6 %, exit 1.
- Les scripts `validate_maisons.mjs`, `strip_check.mjs`, `ablate_fields.mjs`, `check_zones.mjs` restent des outils d'exploration non branchés sur la baseline.
- Reste à l'utilisateur : fournir d'éventuels XML complets supplémentaires (observatoire ADEME) dans `dpe_reels/xml_ademe/` ; le roundtrip pourra les lire (à brancher quand il y en aura).
