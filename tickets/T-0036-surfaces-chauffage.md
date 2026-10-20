# T-0036 — Chauffage à plusieurs installations : surfaces comptées deux fois

- **Statut :** DONE
- **Priorité :** P0
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-01 (R-a / OBS-005, OBS-019)
- **Dépendances :** aucune

## Contexte / pourquoi
Deux installations sans surface chauffent chacune 100 % de la maison : EP 151 -> 301 kWh/m² (C -> E) sans aucun message ; une première installation à 150 m² donne une seconde surface de −50 m².

## Critères d'acceptation
- `validate()` refuse les surfaces incohérentes (toutes renseignées sauf au plus une, chacune > 0, somme < surface habitable).
- Le builder ne produit jamais de surface négative.
- Tests formulaire, builder et interface.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- Règle de validation : seule la dernière installation peut rester vide (reste du logement) ; les autres ont une surface > 0 ; somme < surface habitable (dernière vide) ou ≤ (toutes renseignées). Le builder borne le reste à 0.
- Interface : « Ajouter une installation » coupe la surface en deux (première = moitié) pour que l'état reste valide.
- Tests : `test/surfaces_chauffage.test.mjs` (7).
