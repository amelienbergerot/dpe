# T-0013 — Éprouver l'outil sur des DPE réels (non-régression chiffrée)

- **Statut :** TODO
- **Priorité :** P1
- **Dépendances :** T-0012 (souhaitable)

## Contexte / pourquoi
Exigence : l'outil doit être éprouvé face à des DPE réels. État actuel : 50 maisons reproductibles sur 130, EP ±10 % : 46/50, même étiquette 39/50. Les cas exclus relèvent de T-0003 à T-0006.

## Approche envisagée
Automatiser `roundtrip.mjs` + `validate_maisons.mjs` en un rapport unique (JSON + tableau) comparé à une baseline versionnée (`validation/baseline.json`) ; échec si régression au-delà d'un seuil. Documenter l'obtention des fixtures Open3CL. Chercher d'autres DPE réels (licence/anonymisation). Analyser les 4 maisons hors ±10 %.

## Critères d'acceptation
- `npm run validate` produit le rapport et le compare à la baseline.
- Seuils de régression documentés.
- Analyse écrite des écarts résiduels.

## Questions ouvertes
- L'utilisateur dispose-t-il de DPE réels supplémentaires (hors fixtures Open3CL) ?

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
(à compléter)
