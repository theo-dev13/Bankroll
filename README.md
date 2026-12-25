# Mizlio — gestion de paris sportifs

> Anciennement « Bankroll ». L'adresse du site, la base Supabase et les clés de stockage (`bankroll.*`) gardent ce nom pour ne perdre aucune donnée.
> Identité : variables CSS au bloc « MIZLIO » de `index.html` (thèmes Minuit et Riviera), icônes Lucide (licence ISC).

Application web (un seul fichier `index.html`, sans dépendance) pour suivre sa bankroll et ses paris sportifs.

## Design

Interface sombre et claire (thème auto), barre d'onglets en bas sur iPhone, barre latérale sur iPad et ordinateur, graphique interactif de la bankroll (7J à MAX), masquage des montants.

## Paris combinés

- Une fiche par sélection : sport, compétition, match, date et heure, type de pari (16 marchés, champs adaptés), pronostic, cote, statut.
- Ajout, duplication, suppression et réorganisation des sélections.
- Cote totale calculée (produit des cotes), cote finale du bookmaker saisissable (boost, sélections corrélées), mise comptée une seule fois.
- Règles automatiques : une sélection perdue = combiné perdu ; toutes gagnées = gagné ; remboursée/annulée = cote 1,00 ; tout annulé = mise remboursée ; sinon le combiné reste ouvert. Correction manuelle possible.
- **Ajout d’un pari en quelques secondes** : bouton + → importer une ou plusieurs captures, scanner un ticket avec l’appareil photo, coller une image, coller le texte du ticket, ou saisie manuelle.
- **Lecture des tickets sur l’appareil** (Tesseract, gratuit, rien n’est envoyé) : PNG, JPEG, WEBP et HEIC ; recadrage, contraste, netteté, mode sombre, redressement et rotation automatiques ; reconstruction des lignes à partir de la position des mots.
- Reconnaissance : bookmaker, type (simple, combiné, Bet Builder), sélections, matchs, joueurs, marchés, compétitions, cotes, cote totale, mise, gain potentiel, date, statut, freebet, cote boostée. Plusieurs captures d’un même combiné sont fusionnées (sélections en double retirées) ; plusieurs tickets différents sont traités ensemble.
- **Vérification** : capture originale à côté, champs en vert (sûr), orange (à vérifier) ou rouge (manquant), tous modifiables ; contrôle mise × cote = gain, cote totale = produit des cotes, doublons ; rien n’est inventé.
- **Fiche détaillée** de chaque ticket avec le statut de chaque sélection (gagnée, perdue, en attente, annulée, remboursée) et mise à jour automatique du ticket.
- Freebets, cotes boostées, cash out, détection des doublons, brouillon automatique, historique des résultats.
- Statistiques : réussite des sélections et des combinés, rentabilité par nombre de sélections, simples vs combinés, championnats, marchés, calendrier mensuel.

## Lecture des captures par IA (Gemini)

Quand tu es connecté, chaque capture importée est envoyée à la fonction Supabase `bankroll-scan`, qui la fait lire par Gemini (Google AI Studio, offre gratuite) et renvoie les tickets : bookmaker, type, mise, cote, gain, statut, sélections. L'appli contrôle la cohérence (mise × cote = gain, produit des cotes d'un combiné, boost, freebet), recolle un ticket coupé entre deux captures, retire les doublons, puis tu vérifies avant d'enregistrer.

- Mise en place : crée une clé sur https://aistudio.google.com/apikey, puis ajoute-la dans Supabase > Edge Functions > Secrets sous le nom `GEMINI_API_KEY` (optionnel : `GEMINI_MODEL` pour forcer un modèle).
- Sans clé, hors connexion, non connecté ou limite gratuite atteinte : la lecture se fait sur l'appareil comme avant.
- Réglage « Lecture des captures par IA » dans Plus > Réglages pour la désactiver (rien n'est alors envoyé).
- Offre gratuite : Google peut utiliser les images envoyées pour améliorer ses modèles.

## Suivi des scores et validation automatique

Sources : scores ESPN, via la fonction Supabase `bankroll-scores` (`?sport=foot|nhl|nba|tennis`). Désactivable dans Réglages.

- **Football** : chaque sélection est validée dès que le résultat est acquis (« Plus de 2,5 buts » au 3e but, buteur dès son but, 1N2 au coup de sifflet final, etc.).
- **NHL, NBA, tennis (ATP et WTA, simples)** : validation à la fin du match. Vainqueur, plus / moins, handicaps en demi-point, buteurs, passeurs, tirs cadrés, points, rebonds, passes, paniers à 3 points, nombre de sets et de jeux.
- **Prudence** : si la prolongation change le résultat et que le pari ne précise pas ce qui compte, si un joueur n'a pas joué, en cas d'abandon ou de libellé non reconnu, l'appli ne tranche pas.
- **Appli fermée** : la fonction `bankroll-settle` passe toutes les 5 minutes (pg_cron) et valide les matchs terminés des paris synchronisés. Elle n'écrit jamais sur un pari modifié entre-temps, ni sur un pari remis « en cours » à la main.
- **Notifications** (Réglages, par appareil) : pari gagné ou perdu, dernière sélection d'un combiné, pari à régler. Silence de minuit à 8 h, puis un seul bilan (désactivable). Tables `bankroll_push` et `bankroll_notifs`, envoi par `bankroll-settle`. Sur iPhone et iPad, l'appli doit être sur l'écran d'accueil.
- **À régler** : en haut de « En cours », les paris dont le match est fini mais que l'appli n'a pas pu trancher.

Le moteur est dans `js/scores.js`, partagé avec le serveur (`npm run sync:engine` après chaque modification).

- **Tableau de bord** : bankroll actuelle, courbe d'évolution, profit, ROI, taux de réussite, cote moyenne, paris en cours, forme récente et objectif.
- **Paris** : ajout, modification, duplication et suppression ; règlement en un clic (gagné / perdu), remboursé ou cash out ; filtres par statut, sport, période et recherche.
- **Statistiques** : profit et ROI par sport, bookmaker, tranche de cote, type de pari et mois ; records.
- **Calculateur** : taille d'unité, mise Kelly (entier, 1/2, 1/4) avec calcul de la value, cote d'un combiné.
- **Dépôts et retraits**, **réglages** (bankroll de départ, objectif), export CSV, sauvegarde et import JSON.

## Gestion du budget

Page **Budget** (menu Plus, Réglages ou carte du tableau de bord) :

- Limites personnalisables : pertes du jour, de la semaine et du mois, dépôts du mois, argent engagé en même temps, mise maximale en euros et en % de la bankroll. Barres vertes, orange (50 %) puis rouges (80 %).
- Alertes calculées sur tes propres paris : mise inhabituelle, hausse des mises après une défaite, défaites d'affilée, fréquence inhabituelle, limite dépassée, exposition sur un même match.
- Contrôle à l'enregistrement d'un pari qui dépasse une limite.
- Pause de 24 h, 48 h, 7 jours, 30 jours ou durée libre. Pendant la pause, seuls les paris déjà placés peuvent être enregistrés. La pause ne bloque pas les bookmakers (utilise leur auto-exclusion ou celle de l'ANJ).
- Tableau financier : capital initial, solde disponible, argent engagé, capital total, gains potentiels (jamais comptés dans le solde), bénéfice net, dépôts, retraits, solde des freebets, plus forte baisse.

## Synchronisation, sauvegardes et sécurité

- Enregistrement local immédiat (localStorage + copie IndexedDB), synchronisation Supabase automatique, reprise au retour du réseau.
- Indicateur discret : synchronisé, en attente, hors ligne, erreur. Conflits affichés avec choix de la version à garder, jamais d'écrasement silencieux.
- Sauvegarde datée automatique chaque jour, avant chaque restauration et avant chaque import. Restauration avec aperçu et confirmation.
- Export complet en `.json`, import avec aperçu (ajouter ou remplacer), export `.csv` compatible Excel / Numbers.
- Code de verrouillage (4 ou 6 chiffres, stocké sous forme PBKDF2 salée), verrouillage automatique, attente progressive après 5 erreurs.
- Face ID / Touch ID par clé d'accès (WebAuthn) avec vérification réelle de la signature, uniquement sur https.
- Jetons de connexion chiffrés (AES-GCM, clé non exportable du navigateur). Données isolées par utilisateur grâce aux règles RLS de Supabase.
- Déconnexion des autres appareils.
- Appli installable et utilisable hors ligne (`sw.js`), avec proposition de mise à jour.

## Statistiques

Filtres combinables (période, dates, sport, championnat, équipe, bookmaker, type, marché, live, simple / combiné, argent réel / freebet), courbes interactives (bankroll, bénéfice cumulé, baisse, ROI), résultat par jour, calendrier, tranches de cotes, marchés, sports, équipes, bookmakers, combinés, live / avant-match et « Mes habitudes ».

- ROI réel = bénéfice des paris en argent réel ÷ mises réelles réglées non annulées.
- Conversion des freebets = gains nets des freebets ÷ valeur des freebets réglés non annulés.
- Réussite = gagnés ÷ (gagnés + perdus). Les paris en cours sont exclus.
- Le bénéfice d'un combiné n'est jamais réparti entre ses sélections.

## Utilisation

Ouvre `index.html` dans un navigateur, ou active GitHub Pages sur la branche `main` (Settings → Pages).
Les données sont gardées dans le navigateur et, une fois connecté (Réglages → Synchronisation), synchronisées entre appareils via Supabase (table `bankroll_items`, protégée par RLS). L’export CSV et la sauvegarde JSON restent disponibles.

## Écrans allégés

- **Ajouter un pari** : importer une capture ou saisir à la main (match, pronostic, cote, mise). Le reste est dans « Autres » et « Plus d’options ».
- **Corriger mon solde** : toucher le solde, taper le vrai montant, choisir « J’ai perdu des paris » (compte dans les stats) ou « Simple ajustement ». Annulable.
- **Glisser un pari en cours** : à droite gagné, à gauche perdu, avec annulation.
- **Limite de la semaine** sur l’accueil. Les autres blocs s’ajoutent dans Réglages > Personnaliser le tableau de bord.

## Sécurité

- Après toute modification d'un `<script>` de `index.html` : `npm run csp` (sinon le navigateur refuse de démarrer l'appli ; `npm test` le vérifie).
- Données entrantes contrôlées par `SAFE` (appareil, compte, sauvegarde importée). Excel et HEIC ouverts dans `vendor/files/box.html`, un cadre isolé.
- Lecture IA : 100 captures par compte et par jour (`bankroll_scan_take`).
