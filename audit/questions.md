# Questions en suspens
| Question | Importance | Information nécessaire | Méthode | Statut |
|---|---|---|---|---|
| Après le 01/01/2027, quelle étiquette doit être « principale » (1,7 pour tout calcul, ou selon la date du DPE simulé) ? | Haute | Lecture de l'arrêté du 19/08/2026 ; choix produit | Légifrance + décision du porteur | ouvert |
| `sort=_rand` de data-fair est-il stable entre appels ? | Moyenne | Doc data-fair / test de deux appels | deux requêtes, comparer numero_dpe | ouvert |
| Faut-il réécrire l'historique Git pour retirer les _geopoint ? | Moyenne | Politique du porteur, remote partagé ? | décision humaine | ouvert |
| Comportement réel sur mobile et selon l'encodage servi par le serveur cible | Moyenne | Serveur de prod, en-têtes | curl -I sur la prod ; test sur téléphone | ouvert |
| La précision du mode avancé via l'UI (toEngine) est-elle proche des 92/102 annoncés ? | Haute | Variante de roundtrip passant par l'état formulaire | développement R-08 | ouvert |
| L'ordre des tests UI est-il stable sous charge (délais fixes) ? | Faible | Exécutions répétées / CPU bridé | boucle npm test x N | ouvert |
