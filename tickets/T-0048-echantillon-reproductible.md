# T-0048 — Échantillon ADEME hors calibration reproductible

- **Statut :** TODO
- **Priorité :** P2
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-13 (D-4 / OBS-023, Q4)
- **Dépendances :** aucune

## Contexte / pourquoi
Le résultat « 646 maisons hors échantillon » n'est pas rejouable : l'ordre de l'API (`sort=_rand`) n'est pas démontré stable.

## Critères d'acceptation
- Stabilité de l'ordre vérifiée (deux requêtes identiques).
- Liste des `numero_dpe` de l'échantillon versionnée, et option de récupération par identifiants.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
