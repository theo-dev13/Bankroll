# Bankroll — gestion de paris sportifs

Application web (un seul fichier `index.html`, sans dépendance) pour suivre sa bankroll et ses paris sportifs.

## Design

Interface sombre et claire (thème auto), barre d'onglets en bas sur iPhone, barre latérale sur iPad et ordinateur, graphique interactif de la bankroll (7J à MAX), masquage des montants.

## Fonctionnalités

- **Tableau de bord** : bankroll actuelle, courbe d'évolution, profit, ROI, taux de réussite, cote moyenne, paris en cours, forme récente et objectif.
- **Paris** : ajout, modification, duplication et suppression ; règlement en un clic (gagné / perdu), remboursé ou cash out ; filtres par statut, sport, période et recherche.
- **Statistiques** : profit et ROI par sport, bookmaker, tranche de cote, type de pari et mois ; records.
- **Calculateur** : taille d'unité, mise Kelly (entier, 1/2, 1/4) avec calcul de la value, cote d'un combiné.
- **Dépôts et retraits**, **réglages** (bankroll de départ, objectif), export CSV, sauvegarde et import JSON.

## Utilisation

Ouvre `index.html` dans un navigateur, ou active GitHub Pages sur la branche `main` (Settings → Pages).
Les données sont gardées dans le navigateur et, une fois connecté (Réglages → Synchronisation), synchronisées entre appareils via Supabase (table `bankroll_items`, protégée par RLS). L’export CSV et la sauvegarde JSON restent disponibles.
