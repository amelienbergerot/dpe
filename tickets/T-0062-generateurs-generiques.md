# T-0062 — Générateurs « génériques », PAC hybrides et configurations complexes

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-20 (« que manque-t-il à l'outil pour gagner du terrain ? »)
- **Dépendances :** aucune

## Contexte / pourquoi
28 maisons sur 130 sont exclues de la validation XML : générateurs génériques (20), eau chaude (6) et chauffage (7) en configuration complexe ; les PAC hybrides ne sont pas proposées.

## Critères d'acceptation
- Mesurer ce que contiennent ces cas et ce qui est gérable sans dénaturer la méthode.
- Gérer ce qui peut l'être ; documenter le reste.
- Effet mesuré sur la validation.

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Analyse des 25 maisons exclues** (`scratch_debug/cfg_complexes.mjs`, `generique_*.mjs`) : 20 à générateur « générique » (ids 113-119, 142 ; 78-84, 119), 7 chauffages complexes, 2 eau chaude avec solaire.
- **Fait** : l'eau chaude de configuration 3 (« deux systèmes d'ECS dans une maison », chaque système étant simple) est acceptée par la validation, le formulaire sait déjà la décrire (T-0003) : 102 → 105 maisons reproductibles, 2 sur 3 à ±10 % ; baselines mises à jour (A 92/105 à ±10 %, C 91/105, D 99/105).
- **Décision : générateurs génériques non pris en charge.** Le moteur n'a aucune ligne de table pour ces systèmes ; les logiciels renseignent une ligne d'emprunt identique pour tous (ch 79, ecs 69) et un rendement propre. Forcés dans la validation, 17 maisons ajoutées donnent 3 résultats à ±10 % et plusieurs consommations nulles (« pas de valeur forfaitaire trouvée pour rendement_generation »). Les proposer dans l'interface donnerait des résultats faux sans le dire. Dans l'open data ADEME, un générateur non proposé ne concerne que 0,5 % des maisons.
- **Décision : PAC hybrides non proposées** (0,5 % des maisons de l'open data, absentes des DPE de test : aucune mesure possible).
- **Non fait, noté** : un générateur alimentant deux types d'émetteurs, ou deux générateurs sur les mêmes émetteurs (7 maisons, 5 %) : demanderait de décrire plusieurs émetteurs par installation et la pondération du moteur ; solaire thermique (2 %).
- Détails et chiffres dans `validation/README.md` (section « Maisons reproductibles : 102 → 105 »).
