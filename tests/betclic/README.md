# Bankroll • Tests Betclic

## Instruction à donner à Claude Code

Intègre zones.mjs dans le scanner existant de Bankroll. Travaille localement sans envoyer les images. Lis la zone jaune sur les pixels d’origine avant prepCanvas. Passe chaque rectangle au moteur Tesseract.js sur le même support et à la même échelle avec segmentation ligne unique et caractères 0123456789,. puis restaure les paramètres de lecture normale même en cas d’erreur. Évite les lectures simultanées. Garde le mode actuel si aucune zone fiable. Si plusieurs tickets ou valeurs contradictoires, demande une vérification par carte. Ne transforme jamais 330 en 3,30 sans autre preuve. Ne change ni le solde ni l’historique avant validation.

Utilise attendus.json uniquement dans les tests. Ne code aucune valeur ni aucun nom de fichier en dur dans l’application. Mesure séparément cote principale, mise, retour, statut, type et sélections complètes. Ne remplace jamais une cote officielle par le produit des cotes affichées. Teste aussi les changements de taille et les imports multiples. Conserve les fonctions existantes et l’interface. Vérifie les résultats dans Safari iOS et indique explicitement les tests impossibles à réaliser.

## Règles à valider

- Quatre écrans de saisie avec bouton Parier sont des brouillons sans impact sur le solde. En cas de doute, garder le ticket à confirmer. Repérer le champ de mise, les touches rapides, les promotions et le solde séparément.
- Cinq cartes « Prêt à vibrer » sont des partages. Demander si le ticket appartient à l’utilisateur. Le retour est potentiel. La date de pied de carte est celle du ticket.
- Un ticket gagné et un en cours. Les libellés de navigation et boutons ne sont pas des statuts. Ne jamais enregistrer automatiquement.
- Sur les cartes partagées, le match suit le marché. Sur les brouillons, il le précède. Le duo buteur et passeur forme une seule sélection. Distinguer 1 but de 2 ou plus.
- Ne pas fusionner 9666 et 9670 malgré les montants identiques. Ne pas fusionner 9675 et 9677 pour le seul nom de Raphinha.
- Tous les montants du JSON sont en centimes. Les libellés sont normalisés. Le bookmaker est fourni par le contexte pour les images sans logo. Les dates absentes restent nulles.

## Mesure locale

Tesseract 5.5.0 natif, modèle eng, 11 originaux de largeur 1290 px. La détection utilise la couleur et la position puis une lecture en ligne unique. Les résultats dans mesures.txt concernent seulement la cote principale. Le JSON a été annoté à la main. Le contrôle arithmétique compare uniquement les données de référence. Aucun test de Tesseract.js ou Safari. Échantillon de développement, sans validation indépendante.

Vérification du rapport hors ligne avec Node.js 18 ou plus récent

    node verifier.mjs

Pour refaire les mesures sous Linux avec Node, ImageMagick 6, g++, Tesseract 5 et Leptonica 6, placer les 11 PNG originaux seuls à côté des scripts, puis exécuter

    g++ zone.cpp -o zone -l:libtesseract.so.5 -l:libleptonica.so.6
    OMP_THREAD_LIMIT=1 node bench.mjs > mesures.txt
    node verifier.mjs

Les captures originales et les extraits OCR bruts sont exclus de ce paquet pour protéger les références des tickets. Ne pas les publier. Les tests de bout en bout nécessitent les originaux. Seul zones.mjs est destiné à l’intégration web.
