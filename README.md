# Bankroll — gestion de paris sportifs

Application web (un seul fichier `index.html`, sans dépendance) pour suivre sa bankroll et ses paris sportifs.

## Design

Interface sombre et claire (thème auto), barre d'onglets en bas sur iPhone, barre latérale sur iPad et ordinateur, graphique interactif de la bankroll (7J à MAX), masquage des montants.

## Paris combinés

- Une fiche par sélection : sport, compétition, match, date et heure, type de pari (16 marchés, champs adaptés), pronostic, cote, statut.
- Ajout, duplication, suppression et réorganisation des sélections.
- Cote totale calculée (produit des cotes), cote finale du bookmaker saisissable (boost, sélections corrélées), mise comptée une seule fois.
- Règles automatiques : une sélection perdue = combiné perdu ; toutes gagnées = gagné ; remboursée/annulée = cote 1,00 ; tout annulé = mise remboursée ; sinon le combiné reste ouvert. Correction manuelle possible.
- Import d’un ticket depuis une capture d’écran (lecture sur l’appareil, sans service payant) ou depuis le texte copié.
- Freebets, cotes boostées, cash out, détection des doublons, brouillon automatique, historique des résultats.
- Statistiques : réussite des sélections et des combinés, rentabilité par nombre de sélections, simples vs combinés, championnats, marchés, calendrier mensuel.

## Suivi des scores en direct

Les paris de football en cours sont suivis automatiquement (scores ESPN, via la fonction Supabase `bankroll-scores`). Chaque sélection est validée dès que le résultat est acquis : « Plus de 2,5 buts » au 3e but, buteur dès son but, score exact perdu dès qu’il est dépassé, passeur et joueur décisif dès leur passe ou leur but, tirs cadrés et corners dès que le seuil est atteint, 1N2 et double chance au coup de sifflet final (temps réglementaire). Désactivable dans Réglages.


- **Tableau de bord** : bankroll actuelle, courbe d'évolution, profit, ROI, taux de réussite, cote moyenne, paris en cours, forme récente et objectif.
- **Paris** : ajout, modification, duplication et suppression ; règlement en un clic (gagné / perdu), remboursé ou cash out ; filtres par statut, sport, période et recherche.
- **Statistiques** : profit et ROI par sport, bookmaker, tranche de cote, type de pari et mois ; records.
- **Calculateur** : taille d'unité, mise Kelly (entier, 1/2, 1/4) avec calcul de la value, cote d'un combiné.
- **Dépôts et retraits**, **réglages** (bankroll de départ, objectif), export CSV, sauvegarde et import JSON.

## Utilisation

Ouvre `index.html` dans un navigateur, ou active GitHub Pages sur la branche `main` (Settings → Pages).
Les données sont gardées dans le navigateur et, une fois connecté (Réglages → Synchronisation), synchronisées entre appareils via Supabase (table `bankroll_items`, protégée par RLS). L’export CSV et la sauvegarde JSON restent disponibles.
