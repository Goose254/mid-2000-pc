# À essayer

Tout ce qu'on peut faire dans ce Windows XP, avec le chemin pour y aller et ce qui se passe alors. Le site « Astuces XP » du
simulateur (`www.astuces-xp.pc`) affiche ce fichier et coche ce qui a déjà été essayé.

Une nouvelle fonctionnalité arrive toujours avec sa fiche, ici et dans [A-ESSAYER.en.md](A-ESSAYER.en.md). Une fiche commence par
`<!-- identifiant : programmes et pages montrés -->`, puis un titre et trois lignes : où, comment, résultat. Le simulateur sait
qu'elle a été essayée par `src/common/tips/detect.ts` (ouvrir le programme ou la page suffit) ou par un appel à
`tried('identifiant')` à l'endroit exact où la chose a lieu. Des tests vérifient que chaque programme et chaque page ont leur fiche.

<!-- bureau -->
## Bureau et fenêtres

<!-- fenetres-mosaique : explorer.exe -->
### Ranger les fenêtres en cascade ou en mosaïque
- **Où** : Clic droit sur la barre des tâches
- **Comment** : Ouvrir trois programmes. Clic droit sur une partie vide de la barre, puis « Cascade » ou « Mosaïque verticale ».
- **Résultat** : Les fenêtres se placent toutes seules, côte à côte ou en escalier.

<!-- boutons-lateraux-souris : explorer.exe -->
### Revenir en arrière avec les boutons de côté de la souris
- **Où** : Une fenêtre de l'Explorateur
- **Comment** : Ouvrir Mes documents puis Mes images. Pointer la fenêtre et presser le bouton de retour sur le côté de la souris.
- **Résultat** : La fenêtre revient au dossier d'avant. Le navigateur, lui, ne quitte pas la page.

<!-- selection-au-lasso -->
### Entourer des icônes au lasso
- **Où** : Le Bureau
- **Comment** : Presser le bouton sur un coin vide du Bureau et tirer un rectangle autour des icônes. Ensuite, en faire glisser une.
- **Résultat** : Les icônes touchées s'allument, puis se déplacent toutes ensemble.

<!-- infobulle-securite : wscui.cpl -->
### Faire disparaître le bouclier rouge
- **Où** : Le bouclier près de l'horloge
- **Comment** : Cliquer dessus. Sous « Protection antivirus », « Recommandations... », cocher « J'ai un programme anti-virus que je gère moi-même. », puis OK.
- **Résultat** : La ligne passe à « NON SURVEILLÉ » et le bouclier s'en va, sans le moindre antivirus.

<!-- nettoyage-bureau : fldrclnr.dll -->
### Laisser Windows ranger le Bureau
- **Où** : Clic droit sur le Bureau > Réorganiser les icônes par
- **Comment** : Choisir « Exécuter l'Assistant Nettoyage du Bureau », puis « Suivant > » et « Terminer ».
- **Résultat** : Les raccourcis cochés partent dans un dossier « Raccourcis Bureau non utilisés ».

<!-- jeux -->
## Jeux

<!-- doom-shareware : www.essayez-moi.pc/doom -->
### Jouer à DOOM dans Windows
- **Où** : Internet Explorer > www.toile2000.pc > « DOOM tourne aussi sur ce PC »
- **Comment** : Télécharger, « Ouvrir », installer. Au menu du jeu : New Game. Tirer avec Ctrl, ouvrir les portes avec Espace.
- **Résultat** : Le premier épisode, neuf niveaux, avec la musique. Les parties s'enregistrent sur le disque (F2), Alt+Entrée passe en plein écran.

<!-- doom-mes-niveaux : www.essayez-moi.pc/doom -->
### Ajouter les niveaux du jeu complet à DOOM
- **Où** : DOOM > menu Niveaux
- **Comment** : Cliquer sur « Ajouter mes niveaux... », puis « Parcourir... » et choisir son fichier DOOM.WAD ou DOOM2.WAD sur le vrai ordinateur.
- **Résultat** : DOOM redémarre avec ces niveaux. Le fichier reste dans le navigateur et n'est envoyé nulle part.

<!-- solitaire-vegas : sol.exe -->
### Jouer au Solitaire avec les points Vegas
- **Où** : Démarrer > Tous les programmes > Jeux > Solitaire
- **Comment** : Partie > Options..., cocher Vegas puis « Score cumulatif ». Jouer, puis F2 pour redistribuer.
- **Résultat** : La partie commence à -52 €. Chaque carte montée sur une pile rapporte 5 €, et la dette suit.

<!-- solitaire-cascade : sol.exe -->
### Gagner et regarder les cartes rebondir
- **Où** : Démarrer > Tous les programmes > Jeux > Solitaire
- **Comment** : Cliquer avec le bouton droit sur le tapis pour monter d'un coup toutes les cartes possibles. Finir la partie (« Tirer une carte » aide).
- **Résultat** : Les rois partent les premiers et rebondissent en laissant leur trace. Un clic arrête la cascade.

<!-- freecell-partie-11982 : freecell.exe -->
### Tenter la partie FreeCell n° 11982
- **Où** : Démarrer > Tous les programmes > Jeux > FreeCell
- **Comment** : Appuyer sur F3, taper 11982, puis OK.
- **Résultat** : La même donne que sous Windows, réputée impossible à gagner. Chaque numéro redonne toujours les mêmes cartes.

<!-- spider-indice : spider.exe -->
### Demander un coup à Spider
- **Où** : Démarrer > Tous les programmes > Jeux > Spider Solitaire
- **Comment** : Choisir « Facile : une couleur », puis appuyer plusieurs fois sur A.
- **Résultat** : Les cartes à déplacer puis leur destination s'allument tour à tour. Sans coup possible, on entend un « ding ».

<!-- spider-enregistrer-partie : spider.exe -->
### Reprendre une partie de Spider plus tard
- **Où** : Démarrer > Tous les programmes > Jeux > Spider Solitaire
- **Comment** : Jouer quelques coups, Ctrl+S, fermer le jeu, le rouvrir puis faire Ctrl+O.
- **Résultat** : La partie revient carte pour carte, avec son score et son nombre de coups.

<!-- dame-de-pique-noms : mshearts.exe -->
### Renommer les trois adversaires
- **Où** : Démarrer > Tous les programmes > Jeux > Dame de Pique
- **Comment** : Jeu > Options... (F7), taper les noms de trois proches. Puis ? > Citation...
- **Résultat** : Aude, Michel et Marc laissent la place aux noms choisis. La citation est un vers du Cid.

<!-- dame-de-pique-tonnerre : mshearts.exe -->
### Entendre tomber la dame de pique
- **Où** : Démarrer > Tous les programmes > Jeux > Dame de Pique
- **Comment** : Activer Jeu > Son (F8), passer trois cartes et jouer jusqu'à ce que la dame de pique sorte.
- **Résultat** : Un son à part salue la dame, qui vaut 13 points. Le premier cœur joué a aussi le sien.

<!-- reversi-expert : reversi.exe -->
### Battre l'ordinateur à Reversi en Expert
- **Où** : Démarrer > Tous les programmes > Jeux > Reversi
- **Comment** : Options > Expert, puis viser les quatre coins.
- **Résultat** : Les coups possibles sont marqués sur le plateau. La barre d'état compte les pions noirs et blancs.

<!-- dames-prise-obligatoire : checkers.exe -->
### Forcer une prise aux Dames
- **Où** : Démarrer > Tous les programmes > Jeux > Dames
- **Comment** : Avancer les pions rouges et placer un pion devant un pion blanc pour forcer la prise. Ctrl+Z reprend un coup.
- **Résultat** : La prise est obligatoire, pour l'ordinateur comme pour soi : « Vous devez prendre un pion. »

<!-- demineur-999-mines : winmine.exe -->
### Demander 999 mines au Démineur
- **Où** : Démarrer > Tous les programmes > Jeux > Démineur
- **Comment** : Partie > Personnalisé..., taper Hauteur 24, Largeur 30, Mines 999, puis OK.
- **Résultat** : Le compteur affiche 667, le maximum pour cette grille. La première case cliquée n'est pourtant jamais une mine.

<!-- demineur-deux-boutons : winmine.exe -->
### Ouvrir huit cases avec les deux boutons
- **Où** : Démarrer > Tous les programmes > Jeux > Démineur
- **Comment** : Poser les drapeaux autour d'un chiffre, puis cliquer sur ce chiffre avec les deux boutons à la fois, ou avec la molette.
- **Résultat** : Toutes les autres cases voisines s'ouvrent d'un coup. Un drapeau mal placé fait tout sauter.

<!-- demineur-son : winmine.exe -->
### Faire faire tic-tac au Démineur
- **Où** : Démarrer > Tous les programmes > Jeux > Démineur
- **Comment** : Cocher Partie > Son, puis cliquer sur une case.
- **Résultat** : Le chronomètre bat chaque seconde. La victoire et l'explosion ont aussi leur bruit.

<!-- demineur-record : winmine.exe -->
### Inscrire son nom parmi les champions du Démineur
- **Où** : Démarrer > Tous les programmes > Jeux > Démineur
- **Comment** : Partie > Débutant et vider la grille. Au premier record, taper son nom.
- **Résultat** : Le tableau « Les champions du Démineur » garde le nom et le temps. F2 relance une partie.

<!-- flipper-sauver-navire : grostemps.exe -->
### Sauver un navire au flipper
- **Où** : Démarrer > Tous les programmes > Jeux > Gros Temps (ou Exécuter > pinball)
- **Comment** : Tenir Espace puis lâcher. Batteurs S et L, ou les flèches. Envoyer la bille dans la grotte, à droite, et suivre la consigne du panneau.
- **Résultat** : Un navire en détresse est annoncé, avec un compte à rebours. Six navires au port déclenchent la grande tempête.

<!-- flipper-tilt : grostemps.exe -->
### Secouer le flipper jusqu'au TILT
- **Où** : Démarrer > Tous les programmes > Jeux > Gros Temps
- **Comment** : Pendant qu'une bille roule, appuyer trois fois de suite sur D, K ou G.
- **Résultat** : D'abord « Doucement, la table bouge ! », puis TILT : les batteurs ne répondent plus et le bonus est perdu.

<!-- flipper-a-plusieurs : grostemps.exe -->
### Jouer au flipper à quatre, chacun son tour
- **Où** : Démarrer > Tous les programmes > Jeux > Gros Temps
- **Comment** : Options > Nombre de joueurs > 4 joueurs. Passer le clavier à chaque bille.
- **Résultat** : Le panneau annonce « Joueur 2, bille 1. À vous le quart. » Les meilleurs scores signent le registre du phare.

<!-- atout-pique-zone : shvlzm.exe -->
### Chercher trois joueurs sur Zone.com
- **Où** : Démarrer > Tous les programmes > Jeux > Atout Pique sur Internet
- **Comment** : Cliquer sur Jouer et attendre que la table se remplisse, puis annoncer un nombre de plis.
- **Résultat** : « Recherche de trois joueurs... », puis une table avec un partenaire et deux adversaires, comme en 2001.

<!-- atout-pique-zero-aveugle : shvlzm.exe -->
### Annoncer zéro pli sans voir ses cartes
- **Où** : Démarrer > Tous les programmes > Jeux > Atout Pique sur Internet
- **Comment** : Au moment d'annoncer, avant « Montrer les cartes », cliquer sur « 0 pli - mise doublée ».
- **Résultat** : Les cartes étaient cachées. Il faut maintenant ne ramasser aucun pli, pour deux fois la mise.

<!-- zone-conversation : shvlzm.exe, bckgzm.exe -->
### Dire bonjour à la table
- **Où** : Démarrer > Tous les programmes > Jeux > Atout Pique sur Internet
- **Comment** : Une fois à table, ouvrir la liste « (Sélectionnez un message à envoyer) » sous le jeu et choisir « Bonjour » ou « Bien essayé ».
- **Résultat** : La phrase s'inscrit dans la conversation et un joueur répond souvent quelques secondes après.

<!-- backgammon-zone : bckgzm.exe -->
### Jouer au Backgammon contre un inconnu
- **Où** : Démarrer > Tous les programmes > Jeux > Backgammon sur Internet
- **Comment** : Cliquer sur Jouer, attendre l'adversaire, lancer les dés (Alt+L) et faire glisser les pions.
- **Résultat** : Un adversaire est trouvé après une courte recherche. La partie se joue en match, avec un videau.

<!-- backgammon-doubler : bckgzm.exe -->
### Doubler la mise au Backgammon
- **Où** : Démarrer > Tous les programmes > Jeux > Backgammon sur Internet
- **Comment** : À son tour, avant de lancer les dés, cliquer sur Doubler (Alt+D).
- **Résultat** : L'adversaire accepte, ou rejette et perd la manche.

<!-- programmes -->
## Programmes

<!-- tache-planifiee : mstask.exe -->
### Faire démarrer un programme à l'heure dite
- **Où** : Démarrer > Tous les programmes > Accessoires > Outils système > Tâches planifiées
- **Comment** : Double-cliquer sur « Création d'une tâche planifiée », choisir Calculatrice, une heure dans deux minutes, et terminer.
- **Résultat** : À l'heure prévue, la Calculatrice s'ouvre toute seule.

<!-- defragmenter : dfrg.msc -->
### Défragmenter le disque
- **Où** : Démarrer > Tous les programmes > Accessoires > Outils système > Défragmenteur de disque
- **Comment** : Cliquer sur « Analyser », puis sur « Défragmenter », et regarder la carte du disque.
- **Résultat** : Les fichiers fragmentés se rangent peu à peu pendant environ 45 secondes.

<!-- dxdiag-cube : dxdiag.exe -->
### Faire tourner le cube de Direct3D
- **Où** : Démarrer > Exécuter > dxdiag
- **Comment** : Onglet Affichage, « Tester Direct3D », puis répondre Oui et OK.
- **Résultat** : Un cube tourne en plein écran, une fois pour DirectDraw 7, 8 et 9, puis DxDiag demande si on l'a vu.

<!-- perfmon-compteur : perfmon.msc -->
### Tracer la courbe d'un programme
- **Où** : Démarrer > Exécuter > perfmon.msc
- **Comment** : Cliquer sur « Ajouter » (Ctrl+I), choisir un objet et un compteur, « Ajouter », puis ouvrir d'autres fenêtres.
- **Résultat** : Une courbe de plus défile avec celles du système. Les boutons Histogramme (Ctrl+B) et Rapport (Ctrl+R) changent la vue.

<!-- cmd-couleurs : cmd.exe -->
### Passer l'invite de commandes en vert sur noir
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper color 0a, puis title Matrice. Avec color 1f, le fond devient bleu.
- **Résultat** : Le texte et le titre de la fenêtre changent aussitôt. color 00 est refusé.

<!-- cmd-taskkill : cmd.exe -->
### Fermer un programme à la ligne de commande
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Ouvrir le Bloc-notes avec start notepad, lire tasklist, puis taper taskkill /im notepad.exe.
- **Résultat** : La fenêtre disparaît sans demander d'enregistrer : « Opération réussie : le processus "notepad.exe"... a été arrêté. »

<!-- cmd-shutdown-annuler : cmd.exe -->
### Lancer un compte à rebours d'arrêt, puis l'annuler
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper shutdown -s -t 60 -c "Au lit", puis shutdown -a avant la fin.
- **Résultat** : Une fenêtre d'arrêt décompte les secondes avec le commentaire. shutdown -a la fait disparaître.

<!-- apercu-de-police : fontview.exe -->
### Voir une police sur toutes les tailles
- **Où** : Démarrer > Exécuter > control fonts
- **Comment** : Double-cliquer sur une police, puis faire défiler.
- **Résultat** : L'alphabet, puis « Voix ambiguë d'un cœur qui au zéphyr préfère les jattes de kiwis » de 12 à 72 points.

<!-- narrateur : narrator.exe -->
### Faire lire l'écran par le Narrateur
- **Où** : Tous les programmes > Accessoires > Accessibilité > Narrateur
- **Comment** : Cocher « Lire les caractères tapés », puis taper dans le Bloc-notes et passer d'un bouton à l'autre avec Tab.
- **Résultat** : Chaque touche et chaque bouton est annoncé à voix haute, s'il y a une voix.

<!-- clavier-visuel-survol : osk.exe -->
### Taper sans cliquer
- **Où** : Tous les programmes > Accessoires > Accessibilité > Clavier visuel
- **Comment** : Ouvrir le Bloc-notes, puis Paramètres > « Mode de saisie... » > « Pointer pour sélectionner ». Laisser la souris sur une lettre.
- **Résultat** : La touche s'enfonce seule après une courte attente.

<!-- loupe-negative : magnify.exe -->
### Grossir l'écran en couleurs inversées
- **Où** : Tous les programmes > Accessoires > Accessibilité > Loupe
- **Comment** : Dans « Paramètres de la Loupe », cocher « Inverser les couleurs » et monter le coefficient. Promener la souris.
- **Résultat** : Une bande en haut de l'écran montre en grand, et en négatif, ce qui est sous le pointeur.

<!-- caractere-musical : charmap.exe -->
### Copier une note de musique
- **Où** : Tous les programmes > Accessoires > Outils système > Table des caractères
- **Comment** : Descendre tout en bas, double-cliquer sur ♫, « Copier », puis Ctrl+V dans le Bloc-notes.
- **Résultat** : La note arrive dans le texte, via le presse-papiers.

<!-- aide-f1 : helpctr.exe -->
### Demander de l'aide avec F1
- **Où** : Dans n'importe quel programme
- **Comment** : Ouvrir le Démineur et presser F1. Chercher ensuite un autre mot dans « Rechercher ».
- **Résultat** : Le Centre d'aide et de support s'ouvre sur le sujet du programme.

<!-- visite-guidee : tourstart.exe -->
### Suivre la visite guidée
- **Où** : Démarrer > Tous les programmes > Accessoires > Visite guidée de Windows XP
- **Comment** : Avancer avec « Suivant » et essayer le bouton proposé sur chaque sujet.
- **Résultat** : Cinq sujets, des bases aux jeux, chacun ouvre le programme dont il parle.

<!-- rondepi-nuit : iexplore.exe, www.essayez-moi.pc/, www.essayez-moi.pc/rondepi -->
### Dessiner un rond dans les blés
- **Où** : Internet Explorer > www.essayez-moi.pc > Rondépi
- **Comment** : Télécharger, installer et lancer Rondépi. Choisir un modèle, par exemple « La roue », puis cliquer sur « Passer la nuit » (F9).
- **Résultat** : La figure se couche dans le champ pendant la nuit. Au matin, des nouvelles du fermier, de la gendarmerie ou du journal.

<!-- rondepi-tirage : www.essayez-moi.pc/rondepi -->
### Figer Rondépi avec le tirage de concours
- **Où** : Rondépi > Fichier > Tirage de concours...
- **Comment** : Accepter l'avertissement et attendre.
- **Résultat** : La fenêtre passe à « (Ne répond pas) » pendant le calcul, puis revient toute seule. Kévin a cru son PC planté.

<!-- souffrepc-memoire : taskmgr.exe, www.essayez-moi.pc/souffrepc -->
### Faire manger 16 Mo à SouffrePC
- **Où** : SouffrePC, à installer depuis www.essayez-moi.pc
- **Comment** : Cliquer huit fois sur « Manger 16 Mo », puis ouvrir le Gestionnaire des tâches.
- **Résultat** : Le PC dessiné rougit et tire la langue, et la mémoire du processus grimpe. « Tout recracher » ne la rend pas à Windows.

<!-- calculatrice-binaire : calc.exe -->
### Voir -1 écrit en hexadécimal
- **Où** : Démarrer > Tous les programmes > Accessoires > Calculatrice
- **Comment** : Affichage > Scientifique. Taper 1, cliquer sur +/-, puis cocher Hex. Cocher ensuite Bin.
- **Résultat** : L'écran affiche FFFFFFFFFFFFFFFF, puis une longue rangée de 1. Octet réduit le nombre à huit bits.

<!-- calculatrice-factorielle : calc.exe -->
### Demander la factorielle de 171
- **Où** : Démarrer > Tous les programmes > Accessoires > Calculatrice
- **Comment** : Affichage > Scientifique, taper 170 puis n!. Cliquer sur C, taper 171 puis n!.
- **Résultat** : 170! donne un nombre énorme. 171! affiche « Dépassement de capacité. » et seuls C et CE répondent encore.

<!-- calculatrice-heures-minutes : calc.exe -->
### Changer 2,75 heures en heures et minutes
- **Où** : Démarrer > Tous les programmes > Accessoires > Calculatrice
- **Comment** : Affichage > Scientifique. Taper 2,75 puis cliquer sur dms. Pour revenir, cocher Inv et cliquer de nouveau sur dms.
- **Résultat** : L'écran affiche 2,45 : deux heures et quarante-cinq minutes. Avec Inv, on retrouve 2,75.

<!-- lecteur-visualisations : wmplayer.exe -->
### Regarder la musique en tourbillon
- **Où** : Démarrer > Tous les programmes > Lecteur Windows Media
- **Comment** : Cliquer sur Lire, puis sur le bouton « Sélectionner une visualisation » sous l'image et choisir « Ambiance : Tourbillon ». Essayer « Plein écran ».
- **Résultat** : Des traînées colorées suivent le son. Couper le son (F7) ne fige pas le dessin.

<!-- lecteur-musique-du-vrai-ordinateur : wmplayer.exe -->
### Écouter un morceau de son vrai ordinateur
- **Où** : Démarrer > Tous les programmes > Lecteur Windows Media
- **Comment** : Cliquer sur « Afficher ou masquer la barre de menus », puis Fichier > Ouvrir depuis votre vrai ordinateur... et choisir des fichiers audio.
- **Résultat** : Les morceaux se lisent dans le lecteur de 2004, avec la visualisation. Plusieurs fichiers forment une liste de lecture.

<!-- film-diaporama-titre : moviemk.exe -->
### Monter un film avec les images d'exemple
- **Où** : Démarrer > Tous les programmes > Windows Movie Maker
- **Comment** : Double-cliquer sur deux images de la collection, puis « Créer des titres ou un générique ». « Afficher les transitions vidéo » : glisser Cercle sur le deuxième clip. Lire.
- **Résultat** : Le titre s'affiche sur fond de couleur, puis les images se remplacent dans un cercle qui s'ouvre.

<!-- film-etirer-clip : moviemk.exe -->
### Étirer une image sur la chronologie
- **Où** : Démarrer > Tous les programmes > Windows Movie Maker
- **Comment** : Ajouter une image, cliquer sur « Afficher la chronologie », puis tirer le bord droit du clip.
- **Résultat** : Le clip s'allonge et l'image reste plus longtemps à l'écran, de 1 à 60 secondes.

<!-- film-regarder-wmv : moviemk.exe, mplayer2.exe -->
### Graver son film en .wmv et le revoir
- **Où** : Démarrer > Tous les programmes > Windows Movie Maker
- **Comment** : Avec au moins un clip, cliquer sur « Enregistrer sur mon ordinateur », enregistrer « Mon film.wmv », puis répondre Oui.
- **Résultat** : Le petit Lecteur Windows Media 6.4 s'ouvre et lance le film. Espace le met en pause.

<!-- film-voix-en-bande-son : sndrec32.exe, moviemk.exe -->
### Commenter un film de sa propre voix
- **Où** : Démarrer > Tous les programmes > Accessoires > Divertissement > Magnétophone
- **Comment** : Enregistrer quelques mots au micro, puis Fichier > Enregistrer. Dans Movie Maker, « Importer de l'audio ou de la musique », choisir ce fichier et lire le film.
- **Résultat** : La voix enregistrée accompagne les images. La mention ♪ et le nom du fichier apparaissent au-dessus des clips.

<!-- magnetophone-a-l-envers : sndrec32.exe -->
### Passer le « tada » à l'envers
- **Où** : Démarrer > Tous les programmes > Accessoires > Divertissement > Magnétophone
- **Comment** : Fichier > Ouvrir..., taper C:\WINDOWS\Media\tada.wav. Effets > Inverser, puis Lire. Essayer aussi « Ajouter de l'écho ».
- **Résultat** : Le son de Windows se joue en commençant par la fin. Le tracé vert suit la lecture.

<!-- magnetophone-voix-acceleree : sndrec32.exe -->
### S'enregistrer et s'écouter deux fois plus vite
- **Où** : Démarrer > Tous les programmes > Accessoires > Divertissement > Magnétophone
- **Comment** : Cliquer sur le bouton rouge Enregistrer, autoriser le micro, parler, puis Arrêter. Effets > Augmenter la vitesse (de 100%), puis Lire.
- **Résultat** : La voix devient aiguë et deux fois plus courte. L'enregistrement s'arrête seul au bout d'une minute.

<!-- paint-papier-peint : mspaint.exe -->
### Mettre son dessin en papier peint
- **Où** : Démarrer > Tous les programmes > Accessoires > Paint
- **Comment** : Dessiner, puis Fichier > Définir comme arrière-plan (mosaïque). Enregistrer l'image quand Paint le demande.
- **Résultat** : Le dessin se répète sur tout le Bureau. La version « centré » le pose une seule fois au milieu.

<!-- paint-gomme-couleur : mspaint.exe -->
### Effacer une seule couleur d'un dessin
- **Où** : Démarrer > Tous les programmes > Accessoires > Paint
- **Comment** : Dessiner en rouge et en bleu. Dans la palette, clic gauche sur rouge, clic droit sur jaune. Prendre la Gomme et frotter avec le bouton droit.
- **Résultat** : Le rouge devient jaune sous la gomme. Le bleu et le reste ne bougent pas.

<!-- paint-courbe : mspaint.exe -->
### Tordre un trait avec l'outil Courbe
- **Où** : Démarrer > Tous les programmes > Accessoires > Paint
- **Comment** : Choisir Courbe, tirer un trait droit, puis glisser deux fois à côté du trait, dans deux directions opposées.
- **Résultat** : Le premier glissement courbe le trait, le second en fait un S. Le trait se fige après le second.

<!-- paint-incliner : mspaint.exe -->
### Pencher une image de 30 degrés
- **Où** : Démarrer > Tous les programmes > Accessoires > Paint
- **Comment** : Fichier > Ouvrir..., prendre une image d'exemple. Image > Étirer/Incliner..., puis taper 30 dans Inclinaison, Horizontale.
- **Résultat** : Toute la photo penche et la feuille s'élargit pour la contenir. Ctrl+I inverse ensuite ses couleurs.

<!-- paint-coller-image-reelle : mspaint.exe -->
### Coller une image de son vrai ordinateur
- **Où** : Démarrer > Tous les programmes > Accessoires > Paint
- **Comment** : Copier une image ou faire une capture d'écran sur son ordinateur, puis cliquer dans Paint et faire Ctrl+V.
- **Résultat** : L'image arrive dans Paint. Si elle est plus grande que la feuille, Paint propose de l'agrandir.

<!-- blocnotes-heure-f5 : notepad.exe -->
### Faire écrire l'heure avec F5
- **Où** : Démarrer > Tous les programmes > Accessoires > Bloc-notes
- **Comment** : Appuyer sur F5. Puis changer l'année en double-cliquant sur l'horloge, et appuyer de nouveau sur F5.
- **Résultat** : L'heure et la date s'écrivent dans le texte. La seconde fois, la date suit le réglage de l'horloge de Windows.

<!-- blocnotes-dessous-du-rtf : wordpad.exe, notepad.exe -->
### Regarder l'intérieur d'un document WordPad
- **Où** : Démarrer > Tous les programmes > Accessoires > WordPad
- **Comment** : Mettre un mot en gras, enregistrer sous essai.rtf. Dans le Bloc-notes, Fichier > Ouvrir..., « Tous les fichiers », choisir essai.rtf.
- **Résultat** : Le texte est noyé dans des codes qui commencent par {\rtf1. Le \b marque le gras.

<!-- wordpad-mise-en-forme : wordpad.exe -->
### Taper une lettre en couleur avec des puces
- **Où** : Démarrer > Tous les programmes > Accessoires > WordPad
- **Comment** : Choisir une police et une couleur dans la barre de format, activer Puces, puis Insertion > Date et heure... et prendre le format long.
- **Résultat** : La liste prend ses puces, et la date s'écrit en toutes lettres à l'endroit du curseur.

<!-- installer-imprimante : prnwiz.exe, notepad.exe -->
### Imprimer sans avoir d'imprimante
- **Où** : Démarrer > Tous les programmes > Accessoires > Bloc-notes
- **Comment** : Taper un mot, Fichier > Imprimer..., répondre Oui, puis suivre l'Assistant Ajout d'imprimante jusqu'à Terminer.
- **Résultat** : Windows réclame d'abord une imprimante. Une fois installée, elle figure dans « Imprimantes et télécopieurs ».

<!-- file-d-attente-impression : prnqueue.exe, wordpad.exe -->
### Suivre les pages sortir dans la file d'attente
- **Où** : Une imprimante installée, puis WordPad > Fichier > Imprimer...
- **Comment** : Imprimer avec 10 copies, puis double-cliquer sur l'icône d'imprimante près de l'horloge. Essayer Document > Suspendre.
- **Résultat** : Le compteur de pages avance d'une feuille toutes les deux secondes. Le document suspendu s'arrête net.

<!-- apercu-avant-impression : mspaint.exe, wordpad.exe -->
### Voir son dessin sur la feuille avant d'imprimer
- **Où** : Démarrer > Tous les programmes > Accessoires > Paint
- **Comment** : Avec une imprimante installée : Fichier > Mise en page... pour passer en Paysage, puis Fichier > Aperçu avant impression.
- **Résultat** : La feuille apparaît à l'écran avec ses marges. Deux pages peuvent s'afficher côte à côte si le dessin déborde.

<!-- album-voir-presse-papiers : clipbrd.exe -->
### Voir ce que contient le Presse-papiers
- **Où** : Démarrer > Exécuter > clipbrd
- **Comment** : Copier un morceau de dessin dans Paint, puis ouvrir l'Album. Recommencer en copiant un fichier dans l'Explorateur.
- **Résultat** : La fenêtre Presse-papiers montre l'image copiée, puis le chemin du fichier.

<!-- album-garder-une-page : clipbrd.exe -->
### Garder une copie dans une page de l'Album
- **Où** : Démarrer > Exécuter > clipbrd
- **Comment** : Après avoir copié un texte ou une image : Edition > Coller..., nommer la page. Copier autre chose, puis choisir la page et Edition > Copier.
- **Résultat** : La page reste dans l'Album local et remet son contenu dans le Presse-papiers quand on veut.

<!-- fichiers -->
## Fichiers et disques

<!-- nettoyage-de-disque : cleanmgr.exe -->
### Vider la Corbeille par le Nettoyage de disque
- **Où** : Démarrer > Tous les programmes > Accessoires > Outils système > Nettoyage de disque
- **Comment** : Attendre le calcul, cocher « Corbeille », puis OK et confirmer.
- **Résultat** : La place libérable est chiffrée par catégorie, et la Corbeille est réellement vidée.

<!-- cmd-fichier-bat : cmd.exe, iexplore.exe, www.telecharge.pc/ -->
### Exécuter un fichier .bat
- **Où** : Internet Explorer > www.telecharge.pc
- **Comment** : Télécharger salut.bat et l'ouvrir. L'enregistrer permet aussi de le modifier avec le Bloc-notes, puis de le relancer.
- **Résultat** : Une console bleue salue par le nom du compte, donne le nom de l'ordinateur et la version de Windows.

<!-- cmd-arborescence : cmd.exe -->
### Dessiner l'arborescence du disque
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper tree C:\ /f. Pour garder le résultat : tree C:\ /f > arbre.txt.
- **Résultat** : Tous les dossiers et fichiers de C: défilent en branches. La touche Tab complète les noms.

<!-- corbeille-restaurer : explorer.exe -->
### Repêcher un fichier dans la Corbeille
- **Où** : Icône Corbeille du Bureau
- **Comment** : Glisser un document sur la Corbeille et confirmer. L'ouvrir, sélectionner le fichier, puis « Restaurer cet élément ».
- **Résultat** : Le fichier retourne dans son dossier d'origine.

<!-- annuler-operation : explorer.exe -->
### Annuler un déplacement avec Ctrl+Z
- **Où** : Bureau ou Explorateur
- **Comment** : Glisser un fichier dans un dossier, puis presser Ctrl+Z.
- **Résultat** : Le fichier revient d'où il vient. Le menu Edition annonce d'avance « Annuler Déplacer ».

<!-- glisser-bouton-droit : explorer.exe -->
### Glisser un fichier avec le bouton droit
- **Où** : Une fenêtre de l'Explorateur
- **Comment** : Tirer un fichier sur un dossier en gardant le bouton droit enfoncé, puis relâcher.
- **Résultat** : Un menu demande : « Copier ici », « Déplacer ici » ou « Créer les raccourcis ici ».

<!-- assistant-extraction : zipfldr.dll -->
### Extraire une archive avec l'Assistant
- **Où** : Clic droit sur un fichier .zip
- **Comment** : Choisir « Extraire tout... », cliquer deux fois sur « Suivant > », puis « Terminer » en laissant « Afficher les fichiers extraits » coché.
- **Résultat** : Une barre avance, puis le nouveau dossier s'ouvre.

<!-- raccourci-vers-site : newlinkhere.exe -->
### Poser un site Web sur le Bureau
- **Où** : Clic droit sur le Bureau > Nouveau > Raccourci
- **Comment** : Taper www.habillage-xp.pc, « Suivant > », garder le nom proposé, « Terminer ». Double-cliquer sur la nouvelle icône.
- **Résultat** : La page s'ouvre dans Internet Explorer depuis le Bureau.

<!-- personnaliser-dossier : explorer.exe -->
### Changer l'icône d'un dossier
- **Où** : Dans le dossier : Affichage > Personnaliser ce dossier...
- **Comment** : Cliquer sur « Changer d'icône... », choisir un dessin, OK deux fois. Remonter au dossier parent.
- **Résultat** : Le dossier porte sa nouvelle icône. On peut aussi lui donner un modèle « Images » ou « Musique ».

<!-- fichiers-caches : explorer.exe -->
### Voir les fichiers cachés de C:
- **Où** : Poste de travail > Disque local (C:)
- **Comment** : Outils > Options des dossiers... > Affichage, cocher « Afficher les fichiers et dossiers cachés », OK.
- **Résultat** : NTLDR, boot.ini et d'autres fichiers de démarrage apparaissent, en icônes pâles.

<!-- chercher-un-fichier : explorer.exe -->
### Chercher un mot caché dans un fichier
- **Où** : Démarrer > Rechercher
- **Comment** : « Tous les fichiers et tous les dossiers », taper volcan dans « Un mot ou une phrase dans le fichier : », insérer la disquette « Exposé » et chercher dans A:.
- **Résultat** : Le plan de l'exposé sur les volcans ressort, à rendre lundi.

<!-- chien-de-recherche : explorer.exe -->
### Changer de compagnon de recherche
- **Où** : Explorateur, touche F3
- **Comment** : « Modifier les préférences » : choisir L'enchanteur, Courtney ou Earl. Cliquer ensuite sur le personnage.
- **Résultat** : Le chien s'en va, le nouveau venu arrive et réagit au clic.

<!-- diaporama-photos : shimgvw.dll -->
### Lancer un diaporama plein écran
- **Où** : Démarrer > Mes images
- **Comment** : Double-cliquer sur une image, pivoter avec les flèches rondes du bas, puis presser F11.
- **Résultat** : Les images défilent en plein écran, avec une petite barre de commandes.

<!-- disquette-formater : format.com, insertdisk.exe -->
### Formater une disquette neuve
- **Où** : Poste de travail > Disquette 3½ (A:)
- **Comment** : Double-cliquer sur le lecteur, choisir « Disquette neuve », donner un nom de volume, « Démarrer », OK.
- **Résultat** : Le lecteur gratte pendant que la barre avance, puis « Formatage terminé. »

<!-- disquette-demarrage : format.com -->
### Fabriquer une disquette de démarrage MS-DOS
- **Où** : Poste de travail, clic droit sur A: > Formater...
- **Comment** : Avec une disquette dans le lecteur, cocher « Créer une disquette de démarrage MS-DOS », puis « Démarrer ». La laisser dedans et redémarrer.
- **Résultat** : Le PC démarre sur la disquette, à l'invite A:\>.

<!-- disquette-retiree : insertdisk.exe -->
### Retirer la disquette pendant une copie
- **Où** : Démarrer > Exécuter > insertdisk
- **Comment** : Glisser une disquette dans A:, lancer « Envoyer vers » > A: sur un gros fichier, puis vite, dans « Insérer un disque », « Éjecter ».
- **Résultat** : À la fin de « Copie... », Windows dit qu'il n'y a pas de disque dans le lecteur.

<!-- cd-windows-autorun : insertdisk.exe, setup.exe -->
### Insérer le CD de Windows
- **Où** : Démarrer > Exécuter > insertdisk
- **Comment** : Double-cliquer sur « CD de Windows XP Professionnel », attendre, puis essayer « Vérifier la compatibilité du système ».
- **Résultat** : Le CD se lance seul avec « Bienvenue dans Microsoft Windows XP ».

<!-- cd-audio-lecture-auto : autoplay.exe, insertdisk.exe -->
### Choisir ce que Windows fait d'un CD audio
- **Où** : Démarrer > Exécuter > insertdisk
- **Comment** : Insérer « CD audio « Pour l'ordinateur » ». Choisir « Lire un CD audio », cocher « Toujours effectuer l'action suivante. », OK.
- **Résultat** : Le Lecteur Windows Media joue le disque, et ne posera plus la question.

<!-- graver-un-cd : cdburn.exe -->
### Graver un CD
- **Où** : Démarrer > Exécuter > insertdisk, puis « CD-R (700 Mo) »
- **Comment** : Envoyer un document vers « Lecteur CD (D:) », ouvrir D:, cliquer sur « Graver ces fichiers sur le CD-ROM » et suivre l'Assistant.
- **Résultat** : La gravure dure quelques secondes, puis le tiroir s'ouvre tout seul.

<!-- cle-usb-retrait : hotplug.dll, insertdisk.exe -->
### Retirer la clé USB en toute sécurité
- **Où** : Démarrer > Exécuter > insertdisk, puis « Clé USB de 128 Mo »
- **Comment** : Regarder les bulles, puis cliquer sur la nouvelle icône près de l'horloge et sur la ligne qui commence par « Retirer ».
- **Résultat** : Une bulle annonce « Le matériel peut être retiré en toute sécurité ».

<!-- cle-usb-arrachee : insertdisk.exe -->
### Arracher la clé USB trop tôt
- **Où** : devmgmt.msc > Lecteurs de disque > la clé > Stratégies
- **Comment** : Clé insérée, cocher « Optimiser pour la performance », OK. Copier un fichier sur E:, puis dans les 20 secondes, « Éjecter » depuis insertdisk.
- **Résultat** : « Windows - L'écriture décalée a échoué » : le fichier est perdu.

<!-- internet -->
## Internet

<!-- recherche-barre-adresse : iexplore.exe, www.toile2000.pc/recherche, www.toile2000.pc/ -->
### Chercher un mot depuis la barre d'adresses
- **Où** : Démarrer > Internet
- **Comment** : Cliquer dans la barre d'adresses, taper démineur, puis Entrée.
- **Résultat** : La page de recherche de Toile 2000 liste les pages du petit Web qui contiennent ce mot, avec leur adresse.

<!-- vrai-web : iexplore.exe, www.toile2000.pc/ -->
### Retrouver un vrai site de 2005
- **Où** : Internet Explorer > barre d'adresses
- **Comment** : Taper l'adresse d'un vrai site, www.skyrock.com ou celui de son ancien lycée, et répondre « Oui ». Suivre un lien, puis « Précédente ».
- **Résultat** : La page telle qu'elle était, le même jour en 2005. La barre d'état donne sa date. S'il en manque un morceau, la barre jaune propose d'activer ses scripts.

<!-- web-autre-annee : timedate.cpl, iexplore.exe, www.toile2000.pc/ -->
### Remonter au Web de 1999
- **Où** : Double-clic sur l'horloge, puis Internet Explorer
- **Comment** : Mettre l'année à 1999, OK. Sur l'accueil de www.toile2000.pc, cliquer sur « Le Monde ».
- **Résultat** : Le portail annonce « Le vrai Web de 1999 », et le journal qui s'ouvre est celui de cette année-là. Le Web suit l'horloge du PC.

<!-- site-pas-encore-ne : iexplore.exe -->
### Demander un site qui n'existe pas encore
- **Où** : Internet Explorer > barre d'adresses
- **Comment** : Taper www.github.com, puis cliquer sur « la copie la plus proche ».
- **Résultat** : « La page que vous recherchez n'est pas encore née. » Sa toute première copie, de 2008, s'affiche quand même.

<!-- portail-msn : iexplore.exe, www.msn.pc/, www.catalogue-windows.pc/ -->
### Feuilleter MSN et le Catalogue Windows
- **Où** : Démarrer > Internet
- **Comment** : Taper www.msn.pc, puis www.catalogue-windows.pc.
- **Résultat** : MSN annonce le SMS et le magnétoscope de Papi. Au Catalogue, le logiciel de généalogie de Mamie Josette est encore sous film.

<!-- astuces-xp : iexplore.exe, www.astuces-xp.pc/ -->
### Voir une case se cocher toute seule
- **Où** : Internet Explorer > www.astuces-xp.pc
- **Comment** : Choisir une astuce, la faire dans Windows, puis revenir sur le site.
- **Résultat** : Sa case est cochée. « Au hasard » en propose une que vous n'avez pas encore essayée.

<!-- forum-bidouille : iexplore.exe, www.bidouille.pc/, www.bidouille.pc/sujet/1, www.bidouille.pc/sujet/2 -->
### Lire le forum Bidouille PC
- **Où** : Internet Explorer > Favoris > Bidouille PC - Forum
- **Comment** : Ouvrir le sujet « AU SECOURS écran bleu !!!!!! », puis revenir à l'index et lire « Parler à son PC avec l'invite de commandes ».
- **Résultat** : Sophie a arrêté csrss.exe parce que « y a même pas de voyelles ». En bas de l'index, le forum donne le nom du compte et de l'ordinateur.

<!-- livre-or-kevin : iexplore.exe, membres.toile2000.pc/kevin/, vincent.douay.pc/contact -->
### Signer le livre d'or de Kévin
- **Où** : Internet Explorer > Favoris > La page perso de Kévin
- **Comment** : Descendre jusqu'à « Mon livre d'or », remplir Pseudo et Message, puis cliquer sur « Signer !!! ».
- **Résultat** : Le message s'affiche au-dessus de ceux de Mamie, daté, et reste après avoir fermé la fenêtre.

<!-- portfolio-vincent : iexplore.exe, vincent.douay.pc/, vincent.douay.pc/parcours, vincent.douay.pc/etudes, vincent.douay.pc/etudes/reprise, vincent.douay.pc/etudes/migration, vincent.douay.pc/etudes/lizee, vincent.douay.pc/etudes/sncf, vincent.douay.pc/realisations, vincent.douay.pc/realisations/jalon, vincent.douay.pc/realisations/retro, vincent.douay.pc/competences, vincent.douay.pc/methode, vincent.douay.pc/liens, vincent.douay.pc/contact -->
### Sortir du labyrinthe de vincent.douay.pc
- **Où** : Internet Explorer > www.toile2000.pc > Vincent Douay
- **Comment** : Suivre le menu rubrique par rubrique, d'Accueil à Contact. Ouvrir en chemin une étude de cas et une réalisation.
- **Résultat** : Un point jaune avance dans le labyrinthe du bandeau à chaque rubrique. La page Contact annonce la sortie.

<!-- lien-mailto : iexplore.exe, msimn.exe, vincent.douay.pc/contact -->
### Cliquer sur une adresse de courrier dans une page
- **Où** : Internet Explorer > vincent.douay.pc/contact
- **Comment** : Sous « M'écrire », cliquer sur l'adresse à côté de Courrier.
- **Résultat** : Outlook Express s'ouvre sur un nouveau message, le champ « À » déjà rempli.

<!-- source-page : iexplore.exe, notepad.exe -->
### Lire le code d'une page dans le Bloc-notes
- **Où** : Internet Explorer, sur n'importe quelle page
- **Comment** : Ouvrir Affichage > Source.
- **Résultat** : Le Bloc-notes s'ouvre sur source.txt avec le HTML de la page.

<!-- page-web-bloc-notes : notepad.exe, iexplore.exe -->
### Fabriquer sa page Web
- **Où** : Démarrer > Tous les programmes > Accessoires > Bloc-notes
- **Comment** : Taper <body bgcolor="yellow"><h1>Ma page</h1><a href="http://www.bidouille.pc/">Forum</a>, enregistrer sous page.htm, puis double-cliquer sur le fichier.
- **Résultat** : Internet Explorer affiche la page jaune depuis le disque, et le lien mène au forum. Un <script> serait ignoré.

<!-- page-demarrage : inetcpl.cpl, iexplore.exe -->
### Changer la page de démarrage
- **Où** : Internet Explorer > Outils > Options Internet...
- **Comment** : Aller sur la page voulue, ouvrir les options, cliquer sur « Page actuelle », puis OK. Cliquer ensuite sur le bouton à la maison.
- **Résultat** : Le bouton et les prochaines fenêtres s'ouvrent sur cette page. « Page vierge » donne une fenêtre blanche.

<!-- securite-haute : inetcpl.cpl, iexplore.exe, www.telecharge.pc/ -->
### Interdire tous les téléchargements
- **Où** : Internet Explorer > Outils > Options Internet... > Sécurité
- **Comment** : Monter le niveau sur « Haute », cliquer sur OK, puis cliquer sur salut.bat à www.telecharge.pc.
- **Résultat** : « Alerte de sécurité » : « Vos paramètres de sécurité actuels ne permettent pas le téléchargement de ce fichier. »

<!-- ajouter-favori : iexplore.exe -->
### Garder une page dans les Favoris
- **Où** : Internet Explorer, sur la page à garder
- **Comment** : Appuyer sur Ctrl+D, changer le nom, valider. Puis ouvrir le menu Favoris.
- **Résultat** : La page est dans la liste. C'est un vrai raccourci .url, visible dans le dossier Favoris avec « Organiser les Favoris... ».

<!-- couper-le-reseau : ncstatus.exe, iexplore.exe, www.toile2000.pc/ -->
### Surfer sans réseau
- **Où** : Démarrer > Exécuter > ncstatus.exe
- **Comment** : Cliquer sur « Désactiver », puis ouvrir Internet Explorer.
- **Résultat** : « Impossible d'afficher la page ». Les fichiers .htm du disque s'ouvrent encore. Relancer ncstatus.exe et cliquer sur « Activer ».

<!-- telecharger-salut-bat : iexplore.exe, cmd.exe, www.telecharge.pc/ -->
### Lancer le programme salut.bat
- **Où** : Internet Explorer > www.telecharge.pc
- **Comment** : Cliquer sur salut.bat, puis « Ouvrir ».
- **Résultat** : Une fenêtre bleue salue le compte par son nom, donne le nom de l'ordinateur et attend une touche.

<!-- windows-update-installer : iexplore.exe, www.windowsupdate.pc/, www.windowsupdate.pc/analyse, www.windowsupdate.pc/installer -->
### Installer le Service Pack 2
- **Où** : Internet Explorer > Outils > Windows Update
- **Comment** : Cliquer sur « Rapide », puis sur « Installer les mises à jour ».
- **Résultat** : Une barre avance et les mises à jour s'affichent une à une. « Personnalisée » propose en plus les facultatives et un pilote réseau.

<!-- windows-update-historique : iexplore.exe, appwiz.cpl, www.windowsupdate.pc/historique -->
### Retrouver ses mises à jour installées
- **Où** : Internet Explorer > www.windowsupdate.pc > Historique
- **Comment** : Lire le tableau, puis ouvrir Ajouter ou supprimer des programmes et cocher « Afficher les mises à jour ».
- **Résultat** : Les mises à jour installées figurent aux deux endroits. Windows répond qu'elles ne peuvent pas être supprimées.

<!-- historique-une-page : iexplore.exe -->
### Effacer une seule page de l'historique
- **Où** : Internet Explorer > bouton Historique
- **Comment** : Clic droit sur une page de la liste, ou sur un jour entier, puis « Supprimer ».
- **Résultat** : La page quitte la liste. Les autres restent, ce qui se remarque moins qu'un historique vide.

<!-- style-royale : iexplore.exe, desk.cpl, www.habillage-xp.pc/ -->
### Habiller Windows avec Royale
- **Où** : Internet Explorer > www.habillage-xp.pc
- **Comment** : Télécharger Royale.zip, « Extraire tous les fichiers », puis double-cliquer sur le fichier .msstyles.
- **Résultat** : Propriétés de Affichage s'ouvre avec le style Royale, le bleu brillant de Media Center. Il est signé : rien à modifier.

<!-- style-non-signe : iexplore.exe, www.habillage-xp.pc/, www.bidouille.pc/sujet/4 -->
### Faire accepter un style non signé
- **Où** : Internet Explorer > www.habillage-xp.pc
- **Comment** : Lancer uxtheme-multipatcher.exe, « Patch », Annuler puis Oui face à la Protection de fichiers, redémarrer, ouvrir Luna Inspirat.
- **Résultat** : Le style d'amateur, ignoré jusque-là, s'applique. Sujet « Mon thème ne marche pas » : Sophie y a perdu 3 FPS.

<!-- bloqueur-pop-ups : iexplore.exe, inetcpl.cpl -->
### Laisser un site ouvrir ses publicités
- **Où** : Internet Explorer > Outils > Bloqueur de fenêtre publicitaire intempestive
- **Comment** : Choisir « Paramètres du bloqueur de fenêtres publicitaires intempestives... », taper l'adresse d'un site, puis « Ajouter ».
- **Résultat** : Ses annonces s'ouvrent sans passer par la barre d'informations. « Supprimer » les bloque de nouveau.

<!-- cherche-tout : www.cherche-tout.pc/ -->
### Chercher n'importe quoi sur Cherche-Tout
- **Où** : Internet Explorer > www.cherche-tout.pc
- **Comment** : Taper ce qu'on veut dans la case, puis « CHERCHE ! ».
- **Résultat** : Un frigo, une vache et un fiancé, dans cet ordre, quelle que soit la question.

<!-- page-perso -->
## Votre page perso

<!-- page-perso-ouvrir : iexplore.exe, www.toile2000.pc/ -->
### Ouvrir votre page perso
- **Où** : Internet Explorer > www.toile2000.pc > Voir ma page
- **Comment** : Cliquer sur « Actualiser » (ou F5) pour faire monter le compteur. Avec 15 points, acheter l'« Étoile qui tourne » dans « Mon atelier ».
- **Résultat** : La page se remplit à chaque achat et les visiteurs finissent par venir seuls. Fermée, elle continue au ralenti.

<!-- page-perso-titre : iexplore.exe -->
### Baptiser votre page
- **Où** : Votre page perso > Mon atelier
- **Comment** : Cliquer sur « Changer le titre de la page », taper un titre, puis OK.
- **Résultat** : Il s'affiche en grand sur la page, dans la barre de titre de la fenêtre et dans la recherche de Toile 2000.

<!-- page-perso-coup-de-pouce : iexplore.exe, dfrg.msc, msimn.exe, wmplayer.exe -->
### Faire travailler Windows pour votre page
- **Où** : Votre page perso > Mon atelier > Astuces
- **Comment** : Lire « Coups de pouce de Windows », puis en déclencher un : défragmenter le disque, envoyer un message, lancer un morceau dans le Lecteur Windows Media.
- **Résultat** : +30 % de visites pendant une demi-heure pour un disque défragmenté, +10 % tant que la musique joue. Chaque fenêtre ouverte compte aussi.

<!-- page-perso-amis : msmsgs.exe, msimn.exe -->
### Donner votre adresse aux amis
- **Où** : Windows Messenger ou Outlook Express
- **Comment** : Copier l'adresse de votre page dans la barre d'adresse, puis l'envoyer à Sophie, Kévin, Julien ou Mamie Josette.
- **Résultat** : L'ami vient voir et amène du monde avec lui. Ça marche une fois pour chacun.

<!-- page-perso-pop-ups : iexplore.exe -->
### Devenir le millionième visiteur
- **Où** : Votre page perso, après une centaine de visites
- **Comment** : Cliquer sur la barre jaune qui paraît sous les boutons, puis sur « Toujours autoriser les fenêtres publicitaires intempestives de ce site... ». Garder Ctrl enfoncé en cliquant dans la page n'en laisse passer qu'une.
- **Résultat** : Une annonce s'ouvre de temps en temps. Cliquée avant qu'elle parte, elle amène une foule : millionième visiteur, une de Toile 2000, canard à attraper.

<!-- page-perso-fausse-alerte : iexplore.exe -->
### Croire une fausse alerte
- **Où** : Votre page perso, quand s'ouvre « Alerte du système »
- **Comment** : Cliquer sur OK pour installer la protection gratuite. La fois suivante, fermer l'alerte par sa croix.
- **Résultat** : La barre « Canard Rapide » divise les visites par deux pendant une minute, sauf si vous cliquez sur « Désinstaller ». La croix fait gagner quelques visites.

<!-- page-perso-saison : iexplore.exe, timedate.cpl -->
### Fêter Noël en plein été
- **Où** : Double-clic sur l'horloge
- **Comment** : Mettre la date au 24 décembre, puis revenir à votre page perso. Essayer ensuite le 31 octobre, le 14 février, le 1er avril et le 1er janvier 2000.
- **Résultat** : La page se décore et reçoit 15 % de visites en plus tant que la fête dure.

<!-- page-perso-compteur : explorer.exe, notepad.exe -->
### Tricher sur le compteur de visites
- **Où** : Mes documents > Ma page perso > compteur.txt
- **Comment** : Ouvrir le fichier dans le Bloc-notes, écrire un nombre plus grand et enregistrer.
- **Résultat** : Le compteur de la page croit son fichier sur parole. Kévin, lui, a tout vu et l'écrit dans le livre d'or.

<!-- page-perso-musique : iexplore.exe -->
### Mettre une musique sur votre page
- **Où** : Votre page perso, avec une « Musique MIDI »
- **Comment** : Dans le bloc « Musique », cliquer sur le bouton de lecture. En acheter d'autres ajoute des morceaux.
- **Résultat** : Un petit air de synthé joue tant que la page est ouverte, comme sur toutes les pages perso de l'époque.

<!-- page-perso-mots-cles : iexplore.exe, iexplore.exe, www.toile2000.pc/recherche -->
### Cacher des mots sur votre page
- **Où** : Votre page perso, avec des « Mots-clés blancs sur blanc »
- **Comment** : Faire Edition > Sélectionner tout pour lire ce que la page cache. Puis chercher n'importe quoi depuis la barre d'adresse.
- **Résultat** : Votre page sort en premier à chaque recherche, quel que soit le mot.

<!-- page-perso-refaire : iexplore.exe -->
### Refaire tout le site
- **Où** : Votre page perso > Mon atelier > Boutique
- **Comment** : Passé le milliard de visites, cliquer sur « Refaire tout le site... », puis confirmer.
- **Résultat** : Les compteurs repartent de zéro, avec de l'expérience en plus : 2 % de visites par point, des compétences à apprendre et un nouveau style, tout en Flash pour commencer.

<!-- essayez-moi -->
## Programmes d'Essayez-Moi

<!-- essai-une-minute : iexplore.exe, www.essayez-moi.pc/ -->
### Essayer un programme pendant une minute
- **Où** : Internet Explorer > www.essayez-moi.pc
- **Comment** : Choisir un programme, le télécharger, l'installer, puis le lancer.
- **Résultat** : Une petite barre compte les secondes. À la fin, « Encore une minute » le relance, autant de fois qu'on veut.

<!-- licence-echanger : iexplore.exe, www.essayez-moi.pc/licences -->
### Gagner la licence d'un programme
- **Où** : Votre page perso > Mon atelier > Boutique
- **Comment** : Mettre des points de côté, puis cliquer sur un des « Programmes d'Essayez-Moi ». Pixel en coûte 1 500.
- **Résultat** : Le programme ne s'arrête plus au bout d'une minute. S'il tourne déjà, il s'en aperçoit tout seul.

<!-- tout-debloquer : iexplore.exe, www.essayez-moi.pc/licences -->
### Tout débloquer sans jouer
- **Où** : Internet Explorer > www.essayez-moi.pc/licences
- **Comment** : Cocher « Tout débloquer », puis « Valider ». Ajouter ?tout=1 à l'adresse du simulateur, dans le vrai navigateur, fait la même chose.
- **Résultat** : Tous les programmes tournent sans limite de temps et l'aquarium est au complet. Votre page perso continue comme avant.

<!-- pixel-adopter : www.essayez-moi.pc/pixel -->
### Adopter la chatte de Kévin
- **Où** : www.essayez-moi.pc > Pixel
- **Comment** : L'installer, la lancer, puis ouvrir deux ou trois fenêtres.
- **Résultat** : Pixel se promène sur les barres de titre, saute de l'une à l'autre et s'endort où elle veut. Au bout d'un moment, Kévin demande où elle est passée.

<!-- pixel-gamelle : www.essayez-moi.pc/pixel -->
### Servir des croquettes à Pixel
- **Où** : Clic droit sur Pixel, ou sur son icône près de l'horloge
- **Comment** : Choisir « Servir des croquettes » et la laisser venir.
- **Résultat** : Une gamelle se pose en bas de l'écran. Pixel descend de sa fenêtre et la vide.

<!-- pixel-pelote : www.essayez-moi.pc/pixel -->
### Jouer à la pelote avec Pixel
- **Où** : Clic droit sur Pixel, ou sur son icône près de l'horloge
- **Comment** : Choisir « Lancer la pelote », puis l'attraper à la souris et la relancer.
- **Résultat** : Pixel court après et la pousse de la patte, jusqu'à ce qu'elle en ait assez.

<!-- pixel-porter : www.essayez-moi.pc/pixel -->
### Soulever Pixel
- **Où** : Sur Pixel, où qu'elle soit
- **Comment** : La prendre à la souris, la porter et la lâcher au-dessus d'une fenêtre. Puis la caresser, sans cliquer.
- **Résultat** : Elle pend par la peau du cou et retombe sur ses pattes. Quelques caresses et elle ronronne.

<!-- casse-objets : www.essayez-moi.pc/cassebureau -->
### Passer derrière l'écran
- **Où** : www.essayez-moi.pc > Casse-bureau
- **Comment** : Taper au marteau, scier, brûler ou lâcher les termites (touches 1 à 4) jusqu'à faire de grands trous.
- **Résultat** : Derrière les pixels, il y a des circuits et neuf objets perdus, dont une tranche de jambon. Échap remet l'écran à neuf, avec le devis.

<!-- aquarium-nourrir : www.essayez-moi.pc/aquarium -->
### Nourrir les poissons
- **Où** : www.essayez-moi.pc > Aquarium
- **Comment** : Cliquer dans l'eau, ou appuyer sur F2.
- **Résultat** : Les flocons tombent et tout le monde se presse. D'autres espèces arrivent à mesure que votre page perso reçoit des visites.

<!-- aquarium-vitre : www.essayez-moi.pc/aquarium -->
### Taper à la vitre
- **Où** : Aquarium, devant la pancarte
- **Comment** : Double-cliquer dans l'eau, ou appuyer sur F3.
- **Résultat** : Les poissons détalent. Le poisson-ballon, quand vous en avez un, se gonfle.

<!-- aquarium-veille : desk.cpl, www.essayez-moi.pc/aquarium -->
### Garder les poissons en écran de veille
- **Où** : Aquarium > Affichage
- **Comment** : Choisir « Utiliser comme écran de veille », puis ne plus toucher à la souris.
- **Résultat** : Au bout de quelques minutes, votre aquarium remplit l'écran, avec vos poissons à vous.

<!-- apesanteur-planetes : www.essayez-moi.pc/apesanteur -->
### Faire flotter les fenêtres
- **Où** : www.essayez-moi.pc > Apesanteur
- **Comment** : Lancer une fenêtre par sa barre de titre, puis cliquer sur « Lune », « Jupiter » ou « Plafond ».
- **Résultat** : Fenêtres et icônes dérivent et se cognent, puis tombent selon la pesanteur choisie. « Atterrir » remet tout en place.

<!-- apesanteur-cafe : www.essayez-moi.pc/apesanteur -->
### Boire un café en apesanteur
- **Où** : Apesanteur, sur « Station »
- **Comment** : « Renverser un café », puis cliquer sur les gouttes une à une.
- **Résultat** : Le café flotte en boules qui se coupent et se rejoignent. Il faut toutes les boire pour lire « Plus une goutte. ».

<!-- apesanteur-pixel : www.essayez-moi.pc/apesanteur, www.essayez-moi.pc/pixel -->
### Envoyer Pixel en apesanteur
- **Où** : Apesanteur, avec Pixel lancée
- **Comment** : La regarder flotter un moment, puis cliquer sur « Terre ».
- **Résultat** : Elle dérive en tournant sur elle-même et miaule. Sur Terre, elle retombe sur ses pattes.

<!-- cube-tourner : www.essayez-moi.pc/cube -->
### Passer d'un Bureau à l'autre
- **Où** : www.essayez-moi.pc > Cube
- **Comment** : Ctrl+Alt+→, ou la molette au-dessus du fond du Bureau.
- **Résultat** : L'écran pivote comme la face d'un carton. Chacun des quatre Bureaux garde ses fenêtres.

<!-- cube-emporter : www.essayez-moi.pc/cube -->
### Déménager une fenêtre
- **Où** : Cube
- **Comment** : Ctrl+Alt+Maj+→, ou faire glisser la fenêtre contre le bord de l'écran et attendre un peu.
- **Résultat** : Elle passe l'arête avec vous et s'installe sur le Bureau d'à côté.

<!-- cube-voir : www.essayez-moi.pc/cube -->
### Voir le carton en entier
- **Où** : Cube
- **Comment** : Ctrl+Alt+↓, tirer pour tourner, puis la molette pour s'approcher.
- **Résultat** : Les quatre Bureaux d'un coup, avec leurs fenêtres. Un clic entre dans celui qu'on veut.

<!-- cube-dessous : www.essayez-moi.pc/cube -->
### Lire l'étiquette sous le Bureau
- **Où** : Cube, puis Ctrl+Alt+↓
- **Comment** : Tirer vers le haut jusqu'à voir le dessous du carton.
- **Résultat** : Une étiquette donne la composition, avec de possibles traces de Linux, et deux conseils d'entretien.

<!-- cube-chat : www.essayez-moi.pc/cube, www.essayez-moi.pc/pixel -->
### Chercher qui dort dans le carton
- **Où** : Cube, avec Pixel lancée
- **Comment** : Ctrl+Alt+↓, puis tirer vers le bas pour voir le dessus.
- **Résultat** : Le couvercle est ouvert. Un carton vide ne le reste jamais longtemps.

<!-- cube-linux : www.essayez-moi.pc/cube -->
### Taper sous Linux
- **Où** : Cube > Bureau 4
- **Comment** : Dans la fenêtre de root66, taper help, puis cowsay bonjour, sl ou cat TODO.
- **Résultat** : Tout ne marche pas, mais tout répond. La liste de help n'est pas complète : dir, sudo et vi ont aussi leur réponse.

<!-- demo-gratin : www.essayez-moi.pc/demo -->
### Regarder une démo de 64 Ko
- **Où** : www.essayez-moi.pc > Gratin
- **Comment** : Laisser « Plein écran » et « Musique » cochés, puis « Lancer ».
- **Résultat** : Presque deux minutes d'images et de musique calculées sur place, dans un fichier de 65 536 octets. Tout commence par une pomme de terre.

<!-- demo-recette : www.essayez-moi.pc/demo -->
### Noter la recette du gratin
- **Où** : Gratin, en pleine démo
- **Comment** : Lire le texte qui défile et ne rien toucher jusqu'à la sortie du four.
- **Résultat** : La recette est complète, avec les quantités et la cuisson. Elle finit par « Bon appétit ».

<!-- demo-fromage : www.essayez-moi.pc/demo -->
### Mettre du fromage quand même
- **Où** : Gratin, en pleine démo
- **Comment** : Appuyer sur F. Puis encore, jusqu'à cinq fois.
- **Résultat** : Du gruyère râpé tombe sur l'image et les auteurs protestent. À la cinquième poignée, ils arrêtent tout et ils attendent.

<!-- skins-habillages : www.essayez-moi.pc/skins -->
### Déguiser un lecteur de musique
- **Où** : www.essayez-moi.pc > Zicamp
- **Comment** : Clic droit sur le lecteur > Habillage, et les essayer tous les cinq.
- **Résultat** : Gris, autoradio, cassette, Minitel, lave-linge : un autre appareil à chaque fois, avec ses vrais boutons.

<!-- skins-voisin : www.essayez-moi.pc/skins -->
### Écouter depuis chez le voisin
- **Où** : Zicamp > Égaliseur
- **Comment** : Lancer un morceau, puis cliquer sur « Chez le voisin ». Essayer aussi « Salle de bains » et « La Saxo ».
- **Résultat** : La musique passe à travers le mur : il ne reste que les basses.

<!-- skins-facade : www.essayez-moi.pc/skins -->
### Emporter la façade de l'autoradio
- **Où** : Zicamp, habillage « L'autoradio de la Saxo »
- **Comment** : Appuyer sur « Enlever la façade », puis cliquer à sa place pour la remettre.
- **Résultat** : La musique s'arrête et la façade part dans votre poche, comme sur le parking du lycée.

<!-- skins-crayon : www.essayez-moi.pc/skins -->
### Rembobiner une cassette au crayon
- **Où** : Zicamp, habillage « La cassette de ma sœur »
- **Comment** : Pendant un morceau, cliquer sur une bobine (« Tourner au crayon »), puis la faire tourner à la souris.
- **Résultat** : Le crayon entre dans la bobine et le morceau recule d'autant de tours.

<!-- skins-envers : www.essayez-moi.pc/skins -->
### Retourner la cassette
- **Où** : Zicamp, habillage « La cassette de ma sœur »
- **Comment** : Lancer un morceau, puis cliquer sur la lettre de la face (« Retourner la cassette »).
- **Résultat** : L'autre face est la même bande, dans l'autre sens : le morceau joue à l'envers.

<!-- skins-ulla : www.essayez-moi.pc/skins -->
### Taper ULLA sur le Minitel
- **Où** : Zicamp, habillage « Le Minitel de Mamie Josette »
- **Comment** : Taper ULLA, puis la touche ENVOI. Essayer aussi KEVIN, PIXEL ou 3611.
- **Résultat** : Mamie a fait couper ce service. Les autres mots ont chacun leur réponse.

<!-- skins-mamie : timedate.cpl, www.essayez-moi.pc/skins -->
### Attendre que Mamie décroche
- **Où** : Zicamp, habillage « Le Minitel de Mamie Josette »
- **Comment** : Mettre l'horloge de Windows à 20 h et rester en ligne un peu plus d'une minute.
- **Résultat** : « Allô ? Qui est sur la ligne ? » L'écran se remplit de n'importe quoi, puis la page revient.

<!-- skins-minitel : www.essayez-moi.pc/skins -->
### Raccrocher le Minitel
- **Où** : Zicamp, habillage « Le Minitel de Mamie Josette »
- **Comment** : Écouter un morceau, puis appuyer sur la touche CONNEXION.
- **Résultat** : Le Minitel donne la durée de l'appel et son prix en euros. Mamie Josette a noté la somme.

<!-- skins-essorage : www.essayez-moi.pc/skins -->
### Laisser partir le lave-linge
- **Où** : Zicamp, habillage « Le lave-linge »
- **Comment** : Tourner le bouton ESSORAGE à fond, choisir un morceau qui tape, puis DÉPART.
- **Résultat** : La machine tremble et avance sur le Bureau à chaque coup de grosse caisse. À la fin, il manque une chaussette.

<!-- disquette-julien : www.essayez-moi.pc/disquette, www.bidouille.pc/sujet/5 -->
### Démarrer un autre système que Windows
- **Où** : www.essayez-moi.pc/disquette, puis le lecteur A:
- **Comment** : Ouvrir disquette.exe, cliquer sur « Insérer... », choisir la « Disquette neuve », puis « Écrire ». À la fin, « Redémarrer ».
- **Résultat** : KolibriOS prend la place de Windows, avec son bureau, ses programmes et vingt-cinq jeux, dont Tetris. Pour revenir : Façade du PC, éjecter la disquette, Reset.

<!-- disquette-en-memoire -->
### Sortir la disquette d'un système en marche
- **Où** : KolibriOS, démarré sur la disquette de Julien
- **Comment** : Lancer TETRIS, puis Façade du PC > lecteur de disquettes > « Éjecter Disquette « Julien » ».
- **Résultat** : La partie continue. Le système entier est en mémoire, il n'a plus besoin de sa disquette.

<!-- disquette-echange -->
### Laisser un fichier à Windows depuis un autre système
- **Où** : KolibriOS, démarré sur la disquette de Julien
- **Comment** : Par la Façade du PC, mettre la disquette « Exposé ». Sur le Bureau, ouvrir EOLITE, « Floppy disk /fd/1 », puis F9 et Entrée. Redémarrer sous Windows et ouvrir A:.
- **Résultat** : L'exposé s'ouvrait dans l'autre système, et le fichier créé là-bas attend à côté.

<!-- amis -->
## Amis

<!-- outlook-envoyer-ami : msimn.exe -->
### Écrire à Kévin et attendre sa réponse
- **Où** : Démarrer > Courrier électronique
- **Comment** : « Créer un message », À : Kévin, mettre un objet avec un point d'interrogation, « Envoyer ». Attendre une à trois minutes.
- **Résultat** : Kévin répond en citant le message : il n'en sait rien et renvoie au forum Bidouille. Mamie, Sophie et Julien ont leurs propres réponses.

<!-- courrier-inconnu : msimn.exe -->
### Écrire à une adresse qui n'existe pas
- **Où** : Outlook Express > Créer un message
- **Comment** : Envoyer un message à personne@toile2000.pc, puis ouvrir la Boîte de réception.
- **Résultat** : Le facteur automatique répond en anglais, « Undelivered Mail Returned to Sender » : boîte aux lettres inconnue.

<!-- photo-de-mamie : msimn.exe -->
### Récupérer la photo de Mamie Josette
- **Où** : Démarrer > Courrier électronique > Boîte de réception
- **Comment** : Ouvrir « photo des vacances », cliquer sur Vacances.jpg en haut du message, puis Enregistrer.
- **Résultat** : La photo est dans Mes documents. Mamie écrit en majuscules parce qu'elle ne sait pas les enlever.

<!-- carnet-adresses-export : wab.exe -->
### Exporter le Carnet d'adresses
- **Où** : Démarrer > Tous les programmes > Accessoires > Carnet d'adresses
- **Comment** : Fichier > Exporter..., choisir un nom, puis ouvrir le fichier avec le Bloc-notes.
- **Résultat** : Les quatre amis et leurs numéros, en texte séparé. Fichier > Importer... fait le chemin inverse.

<!-- messenger-mamie : msmsgs.exe -->
### Attendre que Mamie Josette se connecte
- **Où** : Démarrer > Tous les programmes > Windows Messenger
- **Comment** : « Cliquez ici pour vous connecter » et patienter une minute et demie.
- **Résultat** : Sophie écrit la première, puis « Mamie Josette vient de se connecter » monte près de l'horloge. Elle tape lentement, en majuscules.

<!-- messenger-discuter : msmsgs.exe -->
### Parler à un ami sur Messenger
- **Où** : Windows Messenger, une fois connecté
- **Comment** : Double-cliquer sur Julien, écrire « ça va ? », puis essayer « on joue ? » ou « mon pc plante ».
- **Résultat** : Ils répondent au mot reconnu, et le pseudo choisi dans Outils > Options... est repris. Julien annonce 41 °C au repos.

<!-- messenger-emoticones : msmsgs.exe, notepad.exe -->
### Envoyer des émoticônes et garder la conversation
- **Où** : Fenêtre de conversation de Windows Messenger
- **Comment** : Taper (@) (^) (H) ou cliquer sur « Émoticônes », envoyer, puis Fichier > Enregistrer sous...
- **Résultat** : Les codes deviennent un chat, un gâteau et des lunettes noires. La conversation est enregistrée en fichier texte.

<!-- telephone-pres-des-enceintes : msmsgs.exe -->
### Entendre un message avant qu'il arrive
- **Où** : Fenêtre de conversation de Windows Messenger, le son du vrai ordinateur allumé
- **Comment** : Discuter avec Sophie ou Kévin : quelques messages suffisent. Écouter pendant qu'ils écrivent.
- **Résultat** : « Tac-tac-tac, tac-tac-tac, bzz » : un téléphone portable posé près des enceintes, une seconde avant certains messages.

<!-- messenger-bloquer : msmsgs.exe -->
### Bloquer un contact
- **Où** : Fenêtre de conversation de Windows Messenger
- **Comment** : Actions > Bloquer ce contact, puis envoyer un message.
- **Résultat** : Le contact passe « Hors connexion » dans la liste et le message « n'a pas pu être remis ». Actions > Débloquer ce contact répare.

<!-- horloge-parlante : dialer.exe -->
### Appeler l'horloge parlante
- **Où** : Démarrer > Tous les programmes > Accessoires > Communications > Numéroteur téléphonique
- **Comment** : Téléphone > Numéroter..., taper 3699, valider. Monter le son.
- **Résultat** : Tonalité, chiffres qui bipent, sonnerie, puis « Au quatrième top, il sera exactement... » avec l'heure du PC.

<!-- telephoner-ami : dialer.exe, wab.exe -->
### Téléphoner à Mamie Josette
- **Où** : Numéroteur téléphonique
- **Comment** : Téléphone > Numéroter..., taper 02 34 56 78 90, numéro noté dans le Carnet d'adresses.
- **Résultat** : Elle décroche : « Parle plus fort, je t'entends mal. » Un numéro inconnu donne occupé ou sonne dans le vide.

<!-- pc-kevin-place : msimn.exe, homepcs.exe -->
### Prendre la place de Kévin
- **Où** : Outlook Express, sa lettre « AU SECOURS mon père rentre »
- **Comment** : Cliquer sur « S'occuper du PC de Kévin », au-dessus du texte. « Ordinateurs de la maison » y mène aussi.
- **Résultat** : Son ordinateur s'ouvre dans un nouvel onglet, avec un chrono de vingt minutes. Kévin envoie des messages depuis le PC de sa sœur, puis son père prend la souris.

<!-- pc-kevin-tromper -->
### Tromper le père de Kévin
- **Où** : L'ordinateur de Kévin
- **Comment** : Lire le mot sur le Bureau, puis faire disparaître DOOM, le faux bulletin et le reste. Garder un exposé et quelques pages d'historique. « C'est bon, il peut venir » évite d'attendre.
- **Résultat** : Son père ouvre la Corbeille, le menu Démarrer, l'historique et les documents, et repart content. La lettre de Kévin raconte la suite.

<!-- pc-kevin-honnete -->
### Ne rien cacher au père de Kévin
- **Où** : L'ordinateur de Kévin
- **Comment** : Laisser DOOM en place. Sortir le vrai bulletin de la Corbeille puis la vider, effacer le faux et les mauvais exposés, et écrire deux lignes de conclusion au bon.
- **Résultat** : Son père a joué à DOOM en 94. Il le lance, et il ne rend plus la place.

<!-- pc-kevin-parfait -->
### Ne rien laisser à redire chez Kévin
- **Où** : L'ordinateur de Kévin
- **Comment** : Cacher le jeu et le reste, changer le fond d'écran, finir l'exposé, et laisser le vrai bulletin dans « Mes images ».
- **Résultat** : La lettre de Kévin ne contient plus un seul reproche. Pour recommencer, lui écrire un message où il est question de son ordinateur.

<!-- pc-kevin-site : cmd.exe -->
### Refaire la page perso de Kévin
- **Où** : L'ordinateur de Kévin > Mes documents > mon site
- **Comment** : Modifier index.html dans le Bloc-notes, l'enregistrer, puis lancer « mettre en ligne ».
- **Résultat** : Une fenêtre noire envoie la page par FTP. Elle change aussitôt sur `membres.toile2000.pc/kevin/`, même depuis votre ordinateur, et Kévin finit par s'en apercevoir.

<!-- reglages -->
## Réglages

<!-- pilote-ecrans-larges : drvsetup.exe, www.pilotes.pc/ -->
### Gagner les résolutions d'écran large
- **Où** : Internet Explorer > www.pilotes.pc
- **Comment** : Télécharger « ForceWare 81.98 WHQL », Ouvrir, suivre l'installation et redémarrer. Puis clic droit sur le Bureau > Propriétés.
- **Résultat** : Sur un écran assez grand, l'onglet Paramètres propose aussi 1440 × 900, 1680 × 1050 ou 1920 × 1200.

<!-- registre-trainees-souris : regedit.exe -->
### Donner une traîne à la souris par le Registre
- **Où** : Démarrer > Exécuter > regedit
- **Comment** : Ouvrir HKEY_CURRENT_USER\Control Panel\Mouse, double-cliquer sur MouseTrails, taper 10, OK.
- **Résultat** : Le pointeur laisse aussitôt une traînée. Remettre 0 l'enlève.

<!-- meilleures-performances : sysdm.cpl -->
### Enlever les effets visuels
- **Où** : Démarrer > Exécuter > sysdm.cpl
- **Comment** : Onglet Avancé, Performances > Paramètres, choisir « Ajuster afin d'obtenir les meilleures performances », OK.
- **Résultat** : Plus d'animations, d'ombres sous les menus ni de contenu pendant qu'on déplace une fenêtre.

<!-- changer-utilisateur : nusrmgr.cpl -->
### Passer à un autre compte sans rien fermer
- **Où** : Démarrer > Panneau de configuration > Comptes d'utilisateurs
- **Comment** : Créer un compte, puis Démarrer > Fermer la session > Changer d'utilisateur, et choisir l'un ou l'autre.
- **Résultat** : L'accueil indique « programmes en cours d'exécution » sous le premier compte, qui retrouve ses fenêtres.

<!-- mot-de-passe-indication : nusrmgr.cpl -->
### Protéger son compte avec un indice
- **Où** : Démarrer > Panneau de configuration > Comptes d'utilisateurs
- **Comment** : Choisir son compte, « Créer un mot de passe », écrire aussi un indice, fermer la session, puis se tromper.
- **Résultat** : « Avez-vous oublié votre mot de passe ? » Le bouton « ? » affiche l'indice, visible par tout le monde.

<!-- simple-clic : explorer.exe -->
### Ouvrir les icônes d'un seul clic
- **Où** : Explorateur : Outils > Options des dossiers...
- **Comment** : Cocher « Ouvrir les éléments par simple clic (sélection par pointage) », puis OK.
- **Résultat** : Le survol sélectionne, un clic ouvre, sur le Bureau aussi.

<!-- theme-argent-zune : desk.cpl -->
### Habiller Windows en Zune ou en Argent
- **Où** : Clic droit sur le Bureau > Propriétés > Apparence
- **Comment** : Choisir « Zune Style » ou « Royale » dans « Fenêtres et boutons : », ou le modèle « Argent » avec le style Windows XP. OK.
- **Résultat** : Barres de titre, boutons et barre des tâches changent de couleur d'un coup.

<!-- texte-defilant : desk.cpl -->
### Faire défiler son message en veille
- **Où** : Propriétés de Affichage > Écran de veille
- **Comment** : Choisir « Texte défilant », « Paramètres », taper une phrase, OK, puis « Aperçu ».
- **Résultat** : La phrase traverse l'écran noir en grandes lettres rouges, à une hauteur différente à chaque passage.

<!-- tuyaux-3d : desk.cpl -->
### Regarder pousser les tuyaux 3D
- **Où** : Propriétés de Affichage > Écran de veille
- **Comment** : Choisir « Tuyaux 3D » puis « Aperçu ». Ne plus toucher la souris. « Mystère » et « Champ d'étoiles » sont à côté.
- **Résultat** : Des tuyaux de couleur remplissent l'écran, puis recommencent. Un geste les arrête.

<!-- resolution-compte-a-rebours : desk.cpl -->
### Changer de résolution sans répondre
- **Où** : Propriétés de Affichage > Paramètres
- **Comment** : Pousser le curseur vers « Moins », « Appliquer », puis laisser la question sans réponse.
- **Résultat** : « Votre Bureau a été reconfiguré » : un compte à rebours, puis l'ancien écran revient.

<!-- patcher-uxtheme : uxpatch.exe -->
### Modifier uxtheme.dll
- **Où** : www.habillage-xp.pc > UXTheme Multi-Patcher
- **Comment** : Le télécharger, « Ouvrir », cliquer sur « Patch ». À la Protection de fichiers Windows, « Annuler » puis « Oui », et redémarrer.
- **Résultat** : Windows accepte alors les styles non signés, comme Luna Inspirat, du même site.

<!-- remonter-le-temps : timedate.cpl -->
### Changer l'année du PC
- **Où** : Double-clic sur l'horloge
- **Comment** : Mettre l'année à 1999, « Appliquer ». Créer un document texte, puis regarder ses Propriétés.
- **Résultat** : Le fichier est daté de 1999. Le vrai ordinateur, lui, garde son heure.

<!-- temps-internet : timedate.cpl -->
### Remettre l'heure par Internet
- **Où** : Double-clic sur l'horloge > Temps Internet
- **Comment** : Après avoir déréglé l'horloge, cliquer sur « Mettre à jour ». Recommencer avec la connexion désactivée.
- **Résultat** : L'heure revient juste. Sans réseau, Windows annonce une erreur de synchronisation.

<!-- windows-en-anglais : intl.cpl -->
### Passer tout Windows en anglais
- **Où** : Démarrer > Exécuter > intl.cpl
- **Comment** : Onglet « Options régionales » : dans la première liste, choisir English, puis « Appliquer ».
- **Résultat** : Menus, fenêtres et boutons changent de langue sur-le-champ.

<!-- ecouter-les-sons : mmsys.cpl -->
### Écouter un à un les sons de Windows
- **Où** : Démarrer > Exécuter > mmsys.cpl > Sons
- **Comment** : Choisir un événement dans la liste, puis « Écouter ». Essayer ensuite le modèle « Aucun son ».
- **Résultat** : Démarrage, erreur, corbeille : chaque son à la demande. Puis le silence.

<!-- couper-son-wave : sndvol32.exe -->
### Couper les sons avec le mélangeur
- **Où** : Double-clic sur le haut-parleur près de l'horloge
- **Comment** : Sous « Son Wave », cocher « Muet ». Puis provoquer un son, par exemple en vidant la Corbeille.
- **Résultat** : Plus un bruit de Windows. Le réglage général, lui, n'a pas bougé.

<!-- bruits-de-l-ordinateur : mmsys.cpl, dfrg.msc -->
### Régler le ventilateur et le disque dur
- **Où** : Démarrer > Exécuter > mmsys.cpl > Volume
- **Comment** : Sous « Bruits de l'ordinateur », pousser le curseur vers « Haut », « Appliquer », puis lancer dfrg.msc et défragmenter. Décocher la case pour le silence.
- **Résultat** : Le disque gratte tant qu'il travaille et le ventilateur monte peu à peu. Le volume de Windows n'y change rien.

<!-- retirer-les-jeux : appwiz.cpl -->
### Désinstaller les jeux de Windows
- **Où** : Démarrer > Exécuter > appwiz.cpl
- **Comment** : « Ajouter ou supprimer des composants Windows », « Composants », décocher « Jeux » et aller au bout. Ouvrir Démarrer > Tous les programmes.
- **Résultat** : Les jeux ont disparu. La même case les rend.

<!-- traces-de-souris : main.cpl -->
### Laisser une traînée derrière la souris
- **Où** : Démarrer > Exécuter > main.cpl > Options du pointeur
- **Comment** : Cocher « Afficher les traces de la souris », curseur sur « Longue », « Appliquer ». Onglet « Pointeurs » : essayer « Windows noir (extra grand) ».
- **Résultat** : Une file de fantômes suit le pointeur, devenu noir et énorme.

<!-- curseur-clignotant : keyboard.cpl -->
### Régler le clignotement du curseur
- **Où** : Démarrer > Exécuter > keyboard.cpl
- **Comment** : Pousser « Fréquence de clignotement du curseur » d'un bout à l'autre et regarder le témoin. « Appliquer », puis taper dans le Bloc-notes.
- **Résultat** : Le trait d'écriture clignote à toute allure, ou reste fixe avec « Aucune ».

<!-- touches-remanentes : access.cpl -->
### Presser Maj cinq fois
- **Où** : N'importe où sur le Bureau
- **Comment** : Appuyer cinq fois de suite sur Maj, puis OK. Ensuite, presser Ctrl, relâcher, puis S dans le Bloc-notes.
- **Résultat** : Windows propose les touches rémanentes. Ctrl reste retenu et S enregistre.

<!-- sentinelle-sonore : access.cpl -->
### Voir les sons au lieu de les entendre
- **Où** : Démarrer > Exécuter > access.cpl > Son
- **Comment** : Cocher « Utiliser la sentinelle sonore », « Appliquer », puis provoquer un son de Windows.
- **Résultat** : Tout l'écran passe en négatif le temps d'un éclair.

<!-- faire-parler-ordinateur : sapi.cpl -->
### Faire lire une phrase à l'ordinateur
- **Où** : Démarrer > Exécuter > sapi.cpl
- **Comment** : Remplacer le texte d'essai, pousser « Vitesse de la voix » vers « Rapide », puis « Écouter la voix ».
- **Résultat** : La voix de l'appareil lit la phrase, à toute vitesse. Il faut une voix installée.

<!-- tester-une-manette : joy.cpl -->
### Tester une vraie manette
- **Où** : Démarrer > Exécuter > joy.cpl
- **Comment** : Brancher une manette au vrai ordinateur et appuyer sur ses boutons, bouger les sticks.
- **Résultat** : Les numéros des boutons enfoncés et les axes changent en direct.

<!-- couper-le-pare-feu : firewall.cpl, wuaucpl.cpl -->
### Désactiver le pare-feu
- **Où** : Démarrer > Exécuter > firewall.cpl
- **Comment** : Cocher « Désactivé (non recommandé) », OK. Puis ouvrir wscui.cpl.
- **Résultat** : Le Centre de sécurité passe la ligne du pare-feu au rouge.

<!-- couper-les-mises-a-jour : wuaucpl.cpl -->
### Refuser les mises à jour automatiques
- **Où** : Démarrer > Exécuter > wuaucpl.cpl
- **Comment** : Cocher « Désactiver les mises à jour automatiques. », OK. Ouvrir wscui.cpl et cliquer sur « Activer les mises à jour automatiques ».
- **Résultat** : La ligne est « Désactivé » en rouge, puis un clic la remet au vert.

<!-- imprimante-en-pause : prnwiz.exe, prnqueue.exe -->
### Ajouter une imprimante et bloquer un document
- **Où** : Démarrer > Exécuter > prnwiz.exe
- **Comment** : Finir l'Assistant, imprimer depuis le Bloc-notes, double-cliquer sur l'imprimante près de l'horloge, puis Imprimante > « Suspendre l'impression ».
- **Résultat** : Le document reste coincé dans la file, à suspendre, relancer ou annuler.

<!-- pannes -->
## Pannes

<!-- f8-mode-sans-echec -->
### Démarrer en mode sans échec
- **Où** : Redémarrer, puis F8 pendant les tests du BIOS
- **Comment** : Appuyer sur F8 (ou sur le bouton F8 de la Façade du PC) et choisir « Mode sans échec ».
- **Résultat** : La liste des pilotes défile, puis le Bureau est noir, « Mode sans échec » écrit dans les coins, sans aucun son.

<!-- f8-invite-sans-echec : cmd.exe -->
### Démarrer sur l'invite de commandes
- **Où** : Redémarrer, puis F8 pendant les tests du BIOS
- **Comment** : Choisir « Invite de commandes en mode sans échec » et ouvrir la session.
- **Résultat** : Un écran noir et une seule fenêtre, l'Invite de commandes : ni icônes, ni barre des tâches. Taper explorer les fait venir.

<!-- f8-mode-vga -->
### Démarrer en mode VGA
- **Où** : Redémarrer, puis F8 pendant les tests du BIOS
- **Comment** : Choisir « Démarrage en mode VGA » et ouvrir la session.
- **Résultat** : Tout le site passe en 640 × 480, et une bulle parle de la résolution.

<!-- effacer-hal-dll : cmd.exe -->
### Effacer hal.dll
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper del C:\WINDOWS\system32\hal.dll, puis redémarrer. Pour réparer, passer par le CD de Windows.
- **Résultat** : Windows ne démarre plus : « Windows n'a pas pu démarrer car le fichier suivant est manquant ou endommagé » et hal.dll.

<!-- effacer-ntldr : cmd.exe -->
### Effacer NTLDR
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper attrib -r C:\NTLDR, puis del C:\NTLDR, et redémarrer.
- **Résultat** : Un écran noir et deux lignes : « NTLDR manque ». Seul le CD de Windows permet de le recopier.

<!-- effacer-registre-systeme : cmd.exe -->
### Effacer le Registre de la machine
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper del C:\WINDOWS\system32\config\system, puis redémarrer. Démarrer sur le CD, F8, puis R pour réparer.
- **Résultat** : Windows s'arrête au démarrage et nomme \WINDOWS\SYSTEM32\CONFIG\SYSTEM. Il conseille de démarrer sur le CD.

<!-- effacer-winlogon : cmd.exe -->
### Effacer winlogon.exe
- **Où** : Démarrer > Exécuter > cmd
- **Comment** : Taper del C:\WINDOWS\system32\winlogon.exe et redémarrer. Réparer dans la Console de récupération : expand d:\i386\winlogon.ex_
- **Résultat** : Le logo de Windows s'affiche normalement, puis vient l'écran bleu, à chaque démarrage.

<!-- disquette-oubliee : insertdisk.exe, explorer.exe -->
### Oublier une disquette dans le lecteur
- **Où** : Poste de travail > Disquette 3½ (A:)
- **Comment** : Double-cliquer sur A:, insérer la disquette « Exposé », puis redémarrer l'ordinateur.
- **Résultat** : « NTLDR manque » : le BIOS essaie la disquette avant le disque dur. L'éjecter par la Façade du PC.

<!-- console-de-recuperation -->
### Remettre un fichier avec la Console de récupération
- **Où** : Façade du PC pendant le démarrage > Lecteur de CD > CD de Windows XP Professionnel, puis Reset et F12
- **Comment** : Choisir CD-ROM, une touche, puis R. Taper 1, Entrée pour le mot de passe vide, cd system32, puis expand d:\i386\hal.dl_ et exit.
- **Résultat** : « 1 fichier(s) décompressé(s). » : hal.dll est de retour et Windows redémarre.

<!-- reparer-windows-avec-le-cd -->
### Réparer Windows sans perdre ses fichiers
- **Où** : Façade du PC pendant le démarrage > Lecteur de CD > CD de Windows XP Professionnel, puis Reset et F12
- **Comment** : Choisir CD-ROM, une touche, Entrée, F8 pour accepter le contrat, puis R sur l'écran de réparation.
- **Résultat** : Les fichiers sont recopiés, l'ordinateur redémarre et l'installation graphique se termine. Programmes et réglages restent.

<!-- reinstaller-windows -->
### Formater et réinstaller Windows
- **Où** : Façade du PC pendant le démarrage > Lecteur de CD > CD de Windows XP Professionnel, puis Reset et F12
- **Comment** : CD-ROM, une touche, Entrée, F8, Échap, S, Entrée, S : la partition est supprimée. Entrée, choisir un format, puis suivre les écrans.
- **Résultat** : Documents et comptes disparaissent. Viennent la copie, la clé à 25 caractères (au choix) et « Qui va utiliser cet ordinateur ? ». Votre page perso et vos licences, en ligne, sont toujours là.

<!-- ecran-bleu-csrss : taskmgr.exe -->
### Terminer csrss.exe
- **Où** : Clic droit sur la barre des tâches > Gestionnaire des tâches
- **Comment** : Onglet Processus, cliquer sur csrss.exe, puis « Terminer le processus ».
- **Résultat** : Écran bleu immédiat, sans demande de confirmation. L'ordinateur redémarre après une touche ou quelques secondes.

<!-- sans-explorateur : taskmgr.exe, explorer.exe -->
### Terminer explorer.exe
- **Où** : Clic droit sur la barre des tâches > Gestionnaire des tâches
- **Comment** : Onglet Processus, cliquer sur explorer.exe, « Terminer le processus », puis Oui. Pour tout retrouver : Fichier > Nouvelle tâche (Exécuter...), taper explorer, puis OK.
- **Résultat** : Plus d'icônes, plus de barre des tâches, plus de menu Démarrer. Les autres fenêtres restent, et celles qu'on réduit se rangent en bas à gauche. Ctrl+Alt+Fin rouvre le Gestionnaire des tâches.

<!-- pilote-beta-ecran-bleu : drvsetup.exe, iexplore.exe, www.pilotes.pc/, www.bidouille.pc/sujet/3 -->
### Installer un pilote bêta
- **Où** : Internet Explorer > www.pilotes.pc
- **Comment** : Cliquer sur « ForceWare 84.20 BETA », Ouvrir, suivre l'installation, accepter malgré l'avertissement et redémarrer.
- **Résultat** : Écran bleu DRIVER_IRQL_NOT_LESS_OR_EQUAL. Au démarrage suivant, choisir la Dernière bonne configuration connue : Kévin raconte la même histoire sur le forum Bidouille PC.

<!-- pilote-revenir-en-arriere : devmgmt.msc -->
### Revenir à l'ancien pilote graphique
- **Où** : Démarrer > Exécuter > devmgmt.msc
- **Comment** : Après une mise à jour : Cartes graphiques > NVIDIA GeForce 7800 GTX, onglet Pilote, « Revenir à la version précédente », Oui.
- **Résultat** : La version 7.7.7.2 revient. Cela marche aussi en mode sans échec, après l'écran bleu du pilote bêta.

<!-- sans-pilote-graphique : newdev.dll, appwiz.cpl -->
### Retirer le pilote de la carte graphique
- **Où** : Démarrer > Exécuter > appwiz.cpl
- **Comment** : Choisir NVIDIA Drivers, Supprimer, Oui, puis redémarrer. Pour réparer, insérer le CD « Pilotes et utilitaires ».
- **Résultat** : Windows revient en 640 × 480 et 16 couleurs, et l'« Assistant Ajout de nouveau matériel détecté » s'ouvre.

<!-- desactiver-lecteur-cd : devmgmt.msc -->
### Désactiver le lecteur de CD
- **Où** : Démarrer > Exécuter > devmgmt.msc
- **Comment** : Lecteurs de CD-ROM/DVD-ROM > PLEXTOR DVDR PX-716A, bouton « Désactiver », Oui. Ouvrir le Poste de travail.
- **Résultat** : Le lecteur D: n'est plus là. « Activer » le fait revenir.

<!-- couper-le-son-par-les-services : services.msc -->
### Arrêter le service Audio Windows
- **Où** : Démarrer > Exécuter > services.msc
- **Comment** : Sélectionner « Audio Windows » et cliquer sur « Arrêter ».
- **Résultat** : Plus aucun son dans Windows, jusqu'à ce que le service soit redémarré.

<!-- restauration-systeme : rstrui.exe -->
### Revenir à un point de restauration
- **Où** : Démarrer > Tous les programmes > Accessoires > Outils système > Restauration du système
- **Comment** : Créer un point, changer le fond d'écran et créer un document, puis Restaurer mon ordinateur à une heure antérieure.
- **Résultat** : Windows redémarre : le réglage est revenu en arrière, le document est toujours là.

<!-- hors-frequence : desk.cpl -->
### Mettre l'écran hors fréquence
- **Où** : Propriétés de Affichage > Paramètres > Avancé > Écran
- **Comment** : Décocher « Masquer les modes que ce moniteur ne peut pas afficher », choisir 120 hertz, « Appliquer ». Puis ne rien faire.
- **Résultat** : L'écran affiche « HORS FRÉQUENCE ». Sans réponse, l'ancien réglage revient.

<!-- desactiver-le-reseau : ncstatus.exe -->
### Désactiver la connexion réseau
- **Où** : Icône des deux écrans près de l'horloge
- **Comment** : Double-cliquer dessus, « Désactiver ». Essayer d'ouvrir une page dans Internet Explorer.
- **Résultat** : La fenêtre et l'icône disparaissent, et la page ne vient pas. Connexions réseau permet de réactiver.

<!-- desinstaller-carte-reseau : devmgmt.msc, iexplore.exe, www.pilotes.pc/ -->
### Désinstaller la carte réseau
- **Où** : Démarrer > Exécuter > devmgmt.msc
- **Comment** : Cartes réseau, clic droit sur la carte, Désinstaller. Essayer ensuite d'ouvrir www.pilotes.pc.
- **Résultat** : Plus aucun site ne s'ouvre, celui des pilotes compris. Le pilote est sur le CD « Pilotes et utilitaires » livré avec le PC.

<!-- souffrepc-boucle : taskmgr.exe, www.essayez-moi.pc/souffrepc -->
### Faire tourner SouffrePC en rond
- **Où** : Internet Explorer > www.essayez-moi.pc > SouffrePC
- **Comment** : Télécharger, installer, puis cliquer sur « Tourner en rond ». Cliquer ensuite sur la croix de la fenêtre.
- **Résultat** : « (Ne répond pas) », puis « Fin du programme » et le bouton « Terminer maintenant ». Le reste de Windows continue.

<!-- souffrepc-plantage : eventvwr.msc, www.essayez-moi.pc/souffrepc -->
### Diviser par zéro pour de vrai
- **Où** : SouffrePC, à installer depuis www.essayez-moi.pc
- **Comment** : Cliquer sur « Diviser par zéro » ou « Lire à côté de la mémoire ».
- **Résultat** : « souffrepc.exe - Erreur d'application » avec un code et une adresse. L'erreur s'inscrit aussi dans l'Observateur d'événements.

<!-- pc-josette-brancher : msimn.exe, homepcs.exe -->
### Démarrer l'ordinateur de Mamie Josette
- **Où** : Outlook Express, sa lettre « MON ORDINATEUR »
- **Comment** : Cliquer sur « S'occuper du PC de Mamie Josette », au-dessus du texte. Ou éteindre le vôtre et cliquer sur la tour beige, à côté de la vôtre.
- **Résultat** : Son ordinateur démarre dans un nouvel onglet, avec son disque et ses réglages, et s'arrête sur un écran bleu. Le vôtre reste intact.

<!-- pc-josette-photos -->
### Retrouver les photos de Minou
- **Où** : L'ordinateur de Mamie Josette
- **Comment** : Lire le mot que Kévin a laissé sur le Bureau. Remettre les six photos dans « Mes images », puis rendre l'ordinateur.
- **Résultat** : Elle n'en parle plus dans sa lettre : c'est qu'elle les regarde.

<!-- pc-josette-rendre -->
### Rendre à Mamie Josette un ordinateur qui marche
- **Où** : L'ordinateur de Mamie Josette, une fois éteint
- **Comment** : Le réparer avec les outils de Windows : mode sans échec, msconfig, Ajout/Suppression, Restauration du système... Éteindre, cliquer sur votre tour, puis « Rendre l'ordinateur ».
- **Résultat** : Une minute plus tard, elle écrit dans Outlook Express ce qu'elle en pense. S'il est encore malade, son ordinateur revient.

<!-- pc-josette-parfait -->
### Ne rien oublier sur l'ordinateur de Mamie Josette
- **Où** : L'ordinateur de Mamie Josette
- **Comment** : Le rendre avec le son, l'imprimante, un fond d'écran paisible, et l'oiseau toujours sur sa branche.
- **Résultat** : Une lettre sans un seul reproche. Pour recommencer, lui écrire un message où il est question de son ordinateur : Kévin est repassé.

<!-- coulisses -->
## Coulisses

<!-- bios-ordre-et-date -->
### Changer l'heure depuis le BIOS
- **Où** : Redémarrer, puis Suppr pendant les tests du BIOS
- **Comment** : Ouvrir Standard CMOS Features, changer la date ou l'heure avec les touches Page précédente et Page suivante, puis F10 et Y.
- **Résultat** : Au retour dans Windows, l'horloge de la barre des tâches donne la nouvelle heure.

<!-- reculer-chaise -->
### Reculer sa chaise
- **Où** : Démarrer > Arrêter l'ordinateur > Arrêter
- **Comment** : Attendre l'écran noir. Revenir à une autre heure : le matin, en fin d'après-midi, le soir, puis tard dans la nuit.
- **Résultat** : On s'éloigne de l'écran et le bureau apparaît, éclairé selon l'heure de votre horloge. Le bouton de la tour rallume l'ordinateur, et l'on replonge dans l'écran.

<!-- cd-trombone -->
### Changer de CD avec un trombone
- **Où** : Le bureau, ordinateur éteint > le lecteur de CD de la tour
- **Comment** : Cliquer sur le lecteur, puis choisir un disque. Pour démarrer dessus, rallumer et appuyer sur F12.
- **Résultat** : Sans courant, le tiroir s'ouvre quand même, par le petit trou de la façade. Le CD choisi s'y pose, et le BIOS le trouve au démarrage.

<!-- ecouter-le-demarrage -->
### Écouter le PC se mettre en marche
- **Où** : Démarrer > Arrêter l'ordinateur > Arrêter, puis le bouton de la tour
- **Comment** : Rallumer et tendre l'oreille, sans rien toucher jusqu'au Bureau.
- **Résultat** : Le bouton claque, le ventilateur part à fond puis se calme, le disque prend sa vitesse, le lecteur de disquettes grogne, et Windows fait gratter le disque.

<!-- bios-mot-de-passe-oublie -->
### Oublier le mot de passe du BIOS
- **Où** : Redémarrer, puis Suppr pendant les tests du BIOS
- **Comment** : Choisir Set Supervisor Password, taper deux fois un mot, F10 puis Y. Redémarrer, appuyer sur Suppr et se tromper trois fois.
- **Résultat** : L'écran affiche « CMOS checksum error - Defaults loaded » : le mot de passe est effacé, les réglages aussi.

<!-- demarrer-sur-ms-dos : format.com, insertdisk.exe -->
### Démarrer sur une disquette MS-DOS
- **Où** : Poste de travail > Disquette 3½ (A:)
- **Comment** : Insérer la « Disquette neuve », clic droit sur A: > Formater..., cocher « Créer une disquette de démarrage MS-DOS », Démarrer, puis redémarrer.
- **Résultat** : Un vrai A:\> en anglais. Taper c: répond « Invalid drive specification » : le DOS ne lit pas le disque NTFS.

<!-- contrat-de-licence -->
### Lire le contrat de licence
- **Où** : Façade du PC pendant le démarrage > Lecteur de CD > CD de Windows XP Professionnel, puis Reset et F12
- **Comment** : Choisir CD-ROM, une touche, puis Entrée sur « Bienvenue ». Lire avec Page suivante. Échap quitte sans rien installer.
- **Résultat** : Le contrat parle d'« un faux Windows », invite à tout casser et promet une installation plus courte que les 39 minutes d'époque.

<!-- faux-systeme-boot-ini : notepad.exe -->
### Ajouter un faux système dans boot.ini
- **Où** : Démarrer > Exécuter > notepad C:\boot.ini
- **Comment** : Recopier la dernière ligne, changer le nom entre guillemets, enregistrer et redémarrer.
- **Résultat** : « Choisissez le système d'exploitation à démarrer : » avec le nom inventé et un compte à rebours de 30 secondes.

<!-- msconfig-sos : msconfig.exe -->
### Voir les pilotes défiler au démarrage
- **Où** : Démarrer > Exécuter > msconfig
- **Comment** : Onglet BOOT.INI, cocher /SOS, puis OK et Redémarrer.
- **Résultat** : Le logo de Windows est remplacé par la liste des fichiers chargés, ntoskrnl.exe, hal.dll, ACPI.sys...

<!-- observateur-trace-ecran-bleu : eventvwr.msc -->
### Retrouver la trace d'un écran bleu
- **Où** : Démarrer > Exécuter > eventvwr.msc
- **Comment** : Après un écran bleu, ouvrir le journal Système et double-cliquer sur l'erreur de source System Error.
- **Résultat** : Le texte nomme le processus qui « s'est terminé de façon inattendue » et un cliché dans C:\WINDOWS\Minidump.

<!-- gerer-le-poste-de-travail : compmgmt.msc -->
### Ouvrir la Gestion de l'ordinateur
- **Où** : Démarrer > clic droit sur Poste de travail > Gérer
- **Comment** : Déplier l'arborescence et cliquer sur « Gestion des disques ».
- **Résultat** : Le disque 0 avec sa partition C: « Sain (Système) » et le lecteur de CD. Événements, services et matériel sont au même endroit.

<!-- registre-fichier-reg : regedit.exe -->
### Exporter une branche du Registre
- **Où** : Démarrer > Exécuter > regedit
- **Comment** : Sélectionner HKEY_CURRENT_USER\Control Panel, puis Fichier > Exporter..., enregistrer, et ouvrir le fichier dans le Bloc-notes.
- **Résultat** : Un fichier .reg lisible. Modifier une valeur puis double-cliquer sur le fichier réinscrit le réglage.

<!-- stockage-du-faux-pc : stormgmt.msc -->
### Voir ce que le faux PC garde dans le navigateur
- **Où** : Démarrer > Tous les programmes > Accessoires > Outils système > Gestion du stockage local
- **Comment** : Parcourir « Disque virtuel » et « Réglages et données », puis cliquer sur un élément.
- **Résultat** : Chaque réglage et le disque C: s'affichent avec leur taille. Tout s'exporte dans un fichier et se réimporte.

<!-- informations-systeme-export : msinfo32.exe -->
### Sortir la fiche technique du PC
- **Où** : Démarrer > Exécuter > msinfo32
- **Comment** : Parcourir les catégories, puis Fichier > Exporter... et enregistrer le fichier texte.
- **Résultat** : Athlon 64 4000+, 2 Go, GeForce 7800 GTX : un rapport complet à lire dans le Bloc-notes.

<!-- winver-proprietaire : winver.exe -->
### Voir au nom de qui Windows est enregistré
- **Où** : Démarrer > Exécuter > winver
- **Comment** : Lire la fenêtre « À propos de Windows ».
- **Résultat** : La version, et le nom du compte ouvert comme propriétaire.

<!-- deja-active : msoobe.exe -->
### Essayer d'activer Windows
- **Où** : Démarrer > Exécuter > msoobe
- **Comment** : Lire la réponse, puis OK.
- **Résultat** : « Windows est déjà activé. »

<!-- veille-prolongee : powercfg.cpl -->
### Mettre en veille prolongée avec Maj
- **Où** : Démarrer > Arrêter l'ordinateur
- **Comment** : Maintenir Maj : « Mettre en veille » devient « Mettre en veille prolongée ». Cliquer dessus, puis appuyer sur une touche.
- **Résultat** : Écran noir, puis « Reprise de Windows... » avec sa barre. L'option se désactive dans powercfg.cpl.

<!-- restaurer-uxtheme : uxpatch.exe, insertdisk.exe -->
### Obéir à la Protection de fichiers Windows
- **Où** : UXTheme Multi-Patcher
- **Comment** : Insérer le CD de Windows, fermer son menu, cliquer sur « Patch », puis sur « Recommencer ».
- **Résultat** : Windows reprend l'original sur le CD. Avec un autre disque : « Le CD que vous avez fourni n'est pas le bon. »

<!-- registre-run : regedit.exe, msconfig.exe -->
### Lancer un programme au démarrage depuis le Registre
- **Où** : Démarrer > Exécuter > regedit, clé HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run
- **Comment** : Créer une valeur chaîne « Démineur », lui donner `winmine.exe`, puis fermer la session et la rouvrir.
- **Résultat** : Le Démineur s'ouvre tout seul. Il apparaît aussi dans l'onglet Démarrage de msconfig, où une case suffit à l'arrêter.

<!-- deux-pc -->
## Avec deux ordinateurs

<!-- autre-ordinateur : homepcs.exe -->
### Passer d'un ordinateur à l'autre
- **Où** : Le Bureau > Ordinateurs de la maison
- **Comment** : Choisir une tour, puis « Ouvrir dans un nouvel onglet ». Recommencer une fois l'onglet ouvert.
- **Résultat** : L'autre ordinateur est là, avec son propre disque, et celui-ci reste allumé. La deuxième fois, son onglet passe devant.

<!-- net-send-salon : cmd.exe -->
### Envoyer un message à SALON
- **Où** : Ordinateurs de la maison : ouvrir celui du salon, SALON
- **Comment** : Dans le premier onglet : Démarrer > Exécuter, puis net send SALON "à table".
- **Résultat** : SALON affiche une boîte « Service Affichage des messages ». Dans l'autre sens, l'envoi échoue : PC-2005 a ce service arrêté.

<!-- activer-affichage-messages : cmd.exe, services.msc -->
### Recevoir les messages sur PC-2005
- **Où** : Démarrer > Exécuter > services.msc
- **Comment** : Dans « Affichage des messages », passer le démarrage sur manuel et démarrer le service. Puis, depuis SALON : net send PC-2005 coucou.
- **Résultat** : La commande qui répondait « L'alias est introuvable sur le réseau » passe, et la boîte s'affiche sur PC-2005.

<!-- arret-a-distance : cmd.exe -->
### Éteindre SALON depuis PC-2005
- **Où** : Deux onglets ouverts, puis Démarrer > Exécuter
- **Comment** : Lancer shutdown -s -m \\SALON -t 60 -c "Au lit", regarder SALON, puis shutdown -a -m \\SALON.
- **Résultat** : SALON affiche « Arrêt du système » avec le commentaire et un compte à rebours. La deuxième commande l'annule.

<!-- boite-arret-distance : shutdown.exe -->
### Ouvrir la boîte d'arrêt à distance
- **Où** : Démarrer > Exécuter > shutdown -i
- **Comment** : « Parcourir... », choisir SALON, choisir « Redémarrer », écrire un commentaire, puis OK.
- **Résultat** : SALON reçoit l'avertissement et redémarre au bout de 20 secondes.

<!-- bureau-a-distance : mstsc.exe -->
### Voir le vrai bureau de SALON
- **Où** : Démarrer > Tous les programmes > Accessoires > Communications > Connexion Bureau à distance
- **Comment** : Ouvrir d'abord un Bloc-notes sur SALON (deuxième onglet) et y taper un mot. Ici, taper SALON, « Connexion », puis OK.
- **Résultat** : Le bureau de SALON s'ouvre dans la fenêtre avec le texte jamais enregistré. L'onglet SALON retombe à l'écran d'accueil.

<!-- winchat : winchat.exe -->
### Voir l'autre taper lettre par lettre
- **Où** : Démarrer > Exécuter > winchat, avec SALON ouvert dans un deuxième onglet
- **Comment** : Communication > Numéroter..., taper SALON. Sur SALON, ouvrir Conversation dans la barre des tâches et Communication > Décrocher.
- **Résultat** : Le téléphone sonne, puis chaque lettre apparaît chez l'autre au fil de la frappe, fautes comprises.

<!-- liste-de-courses : explorer.exe, notepad.exe -->
### Compléter la liste de courses de SALON
- **Où** : Démarrer > Exécuter > \\SALON
- **Comment** : Ouvrir SharedDocs, puis Courses. Ajouter une ligne et enregistrer.
- **Résultat** : La liste (pain, lait, piles pour la souris) change sur le disque de SALON, qu'il soit ouvert dans un onglet ou non.

<!-- lecteur-reseau : netdrive.exe, netunmap.exe, explorer.exe -->
### Donner la lettre Z: au dossier de SALON
- **Où** : Poste de travail > Outils > Connecter un lecteur réseau...
- **Comment** : Choisir Z:, taper \\SALON\SharedDocs, « Terminer ». Pour l'enlever : Outils > Déconnecter un lecteur réseau...
- **Résultat** : SharedDocs apparaît au Poste de travail comme un disque. SALON éteint, il n'est plus accessible.

<!-- partager-un-dossier : explorer.exe -->
### Partager un dossier avec SALON
- **Où** : Clic droit sur un dossier > Partage et sécurité...
- **Comment** : Créer un dossier dans C:\, cocher « Partager ce dossier sur le réseau », OK. Sur SALON : Exécuter > \\PC-2005.
- **Résultat** : SALON voit le dossier. En y créant quelque chose, il obtient « Accès refusé » tant que la modification n'est pas autorisée.
