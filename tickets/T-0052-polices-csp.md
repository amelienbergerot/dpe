# T-0052 — Polices auto-hébergées et politique de sécurité de contenu

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-17 (S-2, C-3)
- **Dépendances :** aucune

## Contexte / pourquoi
Google Fonts est la seule requête externe (adresse IP envoyée à Google) ; pas de CSP ; LISEZMOI sans recommandation d'en-têtes.

## Critères d'acceptation
- Plus aucune requête externe à l'ouverture de la page.
- CSP restrictive vérifiée dans Chrome.
- LISEZMOI : en-têtes recommandés (charset, compression).

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- **Polices** : Bricolage Grotesque, IBM Plex Sans et Mono, sous-ensemble latin (suffit au français ; ₂ de CO₂, ≈ et ≥ viennent de la police de repli), récupérées par `tools/fetch_fonts.mjs` (via curl : les connexions Node vers Google sont réinitialisées sur cette machine) dans `app/fonts/` (4 fichiers woff2, 154 Ko, `polices.json`, `LICENCES.txt` = OFL 1.1) et intégrées en data: URI par `build_app.mjs`. Le rendu est visuellement identique (capture Chrome). Fichier construit : 2,3 -> 2,7 Mo (0,65 Mo compressé).
- **CSP** (balise meta) : `default-src 'none'`, scripts limités aux **deux empreintes SHA-256** des scripts en ligne calculées au build (fins de ligne normalisées comme le fait l'analyseur HTML : valable que l'arbre soit en CRLF ou LF), `connect-src 'none'`, `form-action 'none'`, `base-uri 'none'`, polices et images en data: uniquement. Le gestionnaire `onsubmit` en ligne a été remplacé par un écouteur.
- Vérifié dans Chrome : la page se calcule normalement avec la CSP active ; avec une empreinte volontairement fausse, le script de l'application est bloqué (résultats vides) : la politique est bien appliquée.
- Archive : `LICENCES-POLICES.txt` ajouté (obligation OFL) ; LISEZMOI : plus de mention de Google Fonts, en-têtes recommandés (charset, compression, cache, nosniff, referrer, frame-ancestors qui ne peut venir que d'un en-tête). Question Q5 (serveur de production) : non vérifiée, dépend de l'hébergeur.
- Tests : `test/csp_polices.test.mjs` (CSP, empreintes recalculées, aucune ressource externe ni gestionnaire en ligne, polices et licence).
