# Audit technique — Estimateur DPE Maison (lecture seule)

- Début : 2026-10-20T21:19:36+02:00
- Commit audité : af8c9f94bf23269afcf31adbc8208b3aa40435d1 (branche main)
- `git status --short` au départ : `?? prompt-audit.md` (seul fichier non suivi)
- Environnement : Windows 11, Node v24.12.0, npm 11.7.0, Git Bash + PowerShell
- Consigne : prompt-audit.md (racine). Aucune modification du projet ; seuls les fichiers de audit/ sont écrits.

## Règles
- Lecture seule du projet. Les commandes qui écrivent (npm test -> pretest build -> dist/, validate:update, deploy)
  sont exécutées sur une COPIE du dépôt dans le scratchpad, pas dans E:\dev\dpe.
- Tout fait cité = lu ou exécuté dans la session. Sinon « Non vérifié ».

## Structure
- progress.md : état d'avancement
- files-reviewed.md : fichiers examinés
- observations.md : constats (ID, domaine, sévérité, confiance, preuve...)
- recommendations.md : recommandations consolidées
- questions.md : points ouverts
- RAPPORT.md : rapport final

## Remarque méthodologique
La section 22 du prompt (« jeu de gestion/simulation de réseau électrique », grid-zero-synthese.md) ne correspond pas
à ce projet : `ls grid-zero*` -> absent, aucun fichier suivi ne contient « grid ». Section jugée NON APPLICABLE
(prompt probablement réutilisé d'un autre projet). Les critères équivalents (séparation calcul/présentation,
déterminisme, sauvegardes, évolution du modèle) sont évalués pour l'estimateur DPE.
