# T-0042 — Sauvegarde locale illisible : ne pas l'écraser en silence

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-07 (R-d, O-2 / OBS-013)
- **Dépendances :** aucune

## Contexte / pourquoi
Une sauvegarde illisible (format futur, JSON tronqué) charge l'exemple, qui écrase la saisie au premier recalcul, sans message.

## Critères d'acceptation
- La sauvegarde illisible est conservée sous une clé de secours.
- Un avertissement indique la cause et propose l'export de la copie.
- Les `catch` silencieux distinguent « absent » et « illisible ».

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- `lireStockage` distingue absent / ok / illisible (cause et texte brut) / indisponible. Une sauvegarde illisible (JSON tronqué, format d'une version future) est copiée telle quelle sous `dpe-maison-v1-illisible` AVANT que la saisie par défaut ne soit enregistrée ; un message donne la cause et le bouton « Télécharger la copie » (qui la retire ensuite du navigateur) reste visible tant qu'elle existe, aux visites suivantes aussi.
- Si le stockage refuse l'écriture de la copie, le texte reste téléchargeable depuis la session en cours.
- `loadFromStorage` conservé (compatibilité) ; fourchette : `evaluerAvecCause` garde le message d'une erreur de calcul, affiché avec « n ignorées (non calculables : cause) » (audit O-2).
- Tests : `test/sauvegarde_illisible.test.mjs` (unitaires et interface).
