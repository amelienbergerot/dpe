# Recommandations consolidées (renvoient aux OBS-xxx de observations.md)

| ID | Prio | Domaine | Recommandation | Constats | Effort | Risque si reportée | Dépend. |
|---|---|---|---|---|---|---|---|
| R-01 | P0 | Exactitude | Valider les surfaces chauffées des installations multiples (toutes renseignées sauf la dernière, somme < sh, > 0) ; plancher à 0 dans builder | OBS-019 | S | Étiquette fausse (C -> E) sur un simple clic « Ajouter une installation » | — |
| R-02 | P0 | Réglementaire | Étiquette principale choisie selon la date (jalonA) : bascule 1,7 au 01/01/2027 ; date du jour injectable et locale | OBS-021, OBS-015 | M | Titre périmé et incohérent avec le panneau à J+73 | R-03 |
| R-03 | P0 | Tests | Tests à dates figées (avant/après 2026-01-01 et 2027-01-01) ; supprimer la dépendance à l'horloge de ui_reglementation | OBS-026 | S | Suite rouge et deploy bloqué le 01/01/2027 | — |
| R-04 | P1 | Frontend | En-tête HTML standard : doctype, lang="fr", meta charset, meta viewport ; test de présence dans dist/ | OBS-001 | XS | Mise en page mobile inactive, mojibake possible selon serveur | — |
| R-05 | P1 | Robustesse | Bornes dans validate() (nombre entier 1..N, sh, année ≤ an+1, surfaces porte > 0) et à l'import (modele ∈ famCh(fam).ids, appoint.gen ∈ APPOINT_IDS) | OBS-020, OBS-028 | S | Résultats absurdes acceptés, gel possible de l'onglet | — |
| R-06 | P1 | Frontend | Décaler les rattachements mur -> plancher à la suppression d'un plancher (comme del-mur) ; test UI | OBS-011 | XS | Ponts thermiques calculés sur le mauvais plancher | — |
| R-07 | P1 | Persistance | Ne jamais écraser une sauvegarde illisible : la conserver sous une autre clé et prévenir | OBS-013 | S | Perte silencieuse de la saisie | — |
| R-08 | P1 | Validation | Mesurer la précision du mode avancé par le chemin réel de l'UI (état formulaire -> toEngine) ou corriger le libellé du pied de page | OBS-016 | M-L | Précision affichée surestimée | — |
| R-09 | P1 | Données | Filtrer `_geopoint` (et champs `_`) dans fetch_ademe_opendata ; régénérer le corpus ; décision humaine sur l'historique Git | OBS-022 | S (+ décision) | Contradiction avec la politique écrite ; coordonnées dans un dépôt poussé | — |
| R-10 | P2 | Frontend | Annuler la fourchette en cours sur saisie invalide / erreur de calcul | OBS-012 | XS | Fourchette périmée affichée | — |
| R-11 | P2 | Tests | Remplacer les attentes fixes (34) par une attente de condition / un signal « calcul terminé » | OBS-018 | S | Échecs intermittents (CI, machine lente) | — |
| R-12 | P2 | Docs | Générer ou retirer les chiffres en dur (tests, précision, Node) ; compléter BACKLOG ; architecture CLAUDE.md | OBS-017, OBS-025 | XS-S | Reprise sur de fausses informations | — |
| R-13 | P2 | Validation | Rendre le hors-échantillon ADEME reproductible (liste numero_dpe versionnée) et recalculé par validate | OBS-023 | S | Chiffres du pied de page non rejouables | R-09 |
| R-14 | P3 | Qualité | Supprimer code mort (builder 241-243, form c0/f0, app eauOk/surlignePont, MAX_ECS_EXTRA local), commentaire faux simple.mjs:86, branche porte largeur | OBS-003, 004, 008, 014 | XS | Faible | — |
| R-15 | P3 | Qualité | Formateur (prettier) + linter (no-unused-vars, no-empty) en commit dédié sans changement fonctionnel | OBS-007 | S | Dette de lisibilité croissante | après R-01..R-07 |
| R-16 | P3 | Outillage | Nettoyer scratch_debug/ (5 scripts cassés, 51 non testés) | OBS-027 | XS | Faible | — |
| R-17 | P3 | Conformité | Polices auto-hébergées ; CSP documentée | OBS-029 | S | Faible (RGPD tiers) | — |
| R-18 | P3 | Qualité | Une seule fonction « pire étiquette » (reglementation.pire) réutilisée par compute et uncertainty | OBS-010 | XS | Faible | — |
