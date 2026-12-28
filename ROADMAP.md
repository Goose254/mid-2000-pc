# Roadmap

État de **mid-2000-pc** au 25 décembre 2026, avec le plan de fidélité à
Windows XP, réalisé. Ce qui est coché existe et a été vérifié dans un navigateur.

## Plan : au plus près de Windows XP

Règle générale : ce qui se voit doit fonctionner, ou être grisé comme le
ferait Windows.

### Programmes manquants

- [x] **Paint** (`mspaint.exe`) : boîte à outils, palette, annulation, ouvrir
  et enregistrer des images sur le disque virtuel, papier peint.
- [x] **Aperçu des images et des télécopies** : double-clic sur une image,
  zoom, rotation, image suivante, miniatures dans l'Explorateur.
- [x] **Invite de commandes** (`cmd.exe`) : `dir`, `cd`, `type`, `copy`,
  `tree`... sur le disque virtuel, historique et complétion.
- [x] **Internet Explorer** (`iexplore.exe`) : pages d'époque servies
  localement, historique, favoris, page « introuvable ». Une vraie adresse montre sa
  copie d'alors, gardée par la Wayback Machine, au jour de l'horloge du PC.
- [x] **Lecteur Windows Media** (`wmplayer.exe`) : lecture, liste,
  visualisations.
- [x] **Solitaire** (`sol.exe`) : règles complètes, tirage par une ou trois
  cartes, cascade de victoire.
- [x] **WordPad** (`wordpad.exe`) : texte enrichi.
- [x] **Jeux** : FreeCell, Spider Solitaire, Dame de Pique, Reversi, Dames.
- [x] **Outlook Express**, **Carnet d'adresses** et **Windows Messenger** : des
  correspondants simulés, aucun message ne quitte le navigateur.
- [x] **Windows Movie Maker** : images, titres, effets, transitions et musique ;
  le film enregistré (`.wmv`, un format propre au site) se lit dans le petit lecteur.
- [x] **Outils** : Éditeur du Registre, Défragmenteur, Nettoyage de disque,
  Magnétophone, Contrôle du volume, Informations système, Table des caractères.
- [x] **Administration** : Services, Gestionnaire de périphériques, Observateur
  d'événements, Gestion des disques, `msconfig`, mode sans échec. Arrêter un
  service ou désactiver un périphérique a son effet (son, réseau).
- [x] **Accessoires ajoutés** : Loupe, Clavier visuel, Gestionnaire de l'Album,
  Numéroteur téléphonique, Connexion Bureau à distance.
- [x] **Outils ajoutés** : Restauration du système, Tâches planifiées, Analyseur
  de performances, Outil de diagnostic DirectX.
- [x] **Jeux ajoutés** : Atout Pique et Backgammon, contre l'ordinateur, et
  « Gros Temps », un flipper original (table, règles, dessins et sons du projet).
  `pinball.exe` l'ouvre aussi.
- [x] **Impression** : Imprimer, Mise en page et Aperçu, communs au Bloc-notes, à
  WordPad, à Internet Explorer et au Carnet d'adresses ; file d'attente.
- [x] **Menus et boîtes de dialogue** revus sur le CD : WordPad (retraits,
  tabulations, options), Gestionnaire des tâches, Éditeur du Registre
  (fichiers `.reg`), Internet Explorer, Carnet d'adresses (CSV), Paint, jeux.
- [x] **Panneaux** : Souris, Clavier, Alimentation, Accessibilité, Sécurité,
  Pare-feu, Réseau, Imprimantes, Polices, Voix ; tous les onglets d'Options Internet.

### Démarrage, pannes et réinstallation

- [x] Ordre de démarrage du BIOS suivi, menus `F12` et `F8`, façade du PC.
- [x] Fichiers système qui comptent : messages de `NTLDR`, `hal.dll`, `boot.ini`
  et du Registre, écran bleu quand un processus manque.
- [x] Disquette MS-DOS, Console de récupération, installation depuis le CD
  (partition, formatage, copie, installation graphique, premier démarrage).
- [x] Disque virtuel dans IndexedDB et bulle « Espace disque insuffisant ».
- [x] `explorer.exe` terminé : plus de Bureau ni de barre des tâches jusqu'à ce
  qu'on le relance ; de même en « Invite de commandes en mode sans échec ».
- [x] Un fichier du site qui n'arrive pas ne laisse plus la page vide : elle se
  recharge, puis l'explique. Pour un programme, Windows l'annonce, et recharge la
  page en redémarrant.

### Les bruits de la machine

- [x] Ventilateur, plateau et tête du disque dur, liés à ce que fait la simulation :
  démarrage, programmes, fichiers, recherche, défragmentation, arrêt, veille.
- [x] Lecteur de disquettes (« Boot Up Floppy Seek » du BIOS compris), CD, tiroir et
  boutons de la façade ; parasites d'un portable avant certains messages de Messenger.
- [x] « Arrêt des disques durs » des Options d'alimentation : le plateau s'arrête et repart.
- [x] Réglage à part du volume de Windows, dans « Sons et périphériques audio ».

### La pièce, ordinateur éteint

- [x] Recul à l'arrêt, plongée dans l'écran au démarrage ; rien autour de Windows tant qu'il tourne.
- [x] Quatre lumières selon l'heure et la saison : jour, stores, lampe de bureau, nuit.
- [x] Tour, CD et disquettes qu'on touche ; la tour de Mamie Josette à côté de la vôtre.
- [x] Cadrage pour les écrans en hauteur, images fixes si le film ne peut pas être lu.

### Le deuxième ordinateur

- [x] « Ordinateurs de la maison » : ouvrir chaque ordinateur dans son onglet, ou y revenir.
- [x] SALON : un PC complet dans un deuxième onglet, avec son disque, ses comptes
  et ses réglages.
- [x] `net send`, `net start`, `net view`, `shutdown` d'un ordinateur à l'autre.
- [x] Bureau à distance sur le vrai bureau de SALON ; la session passe d'un écran
  à l'autre.
- [x] Dossiers partagés : Favoris réseau, `\\SALON`, onglet « Partage », lecteurs
  réseau, `net use` et `net share`, dans les deux sens.
- [x] « Conversation » (`winchat`) : un appel d'un ordinateur à l'autre.
- [ ] Dame de Pique en réseau.

### Les ordinateurs des autres

- [x] Celui de Mamie Josette : ouvert depuis sa lettre ou par sa tour à côté de la vôtre, un pilote qui arrête Windows,
  un faux antivirus, des publicités, des barres d'outils, une page de démarrage volée et
  des photos rangées trop bien. On le rend quand on veut ; sa lettre dépend de l'état du PC.
- [x] Programmes indésirables qu'on retire ou qui refusent, clés `Run` du Registre
  suivies au démarrage et par `msconfig`.
- [x] Celui de Kévin : vingt minutes pour ranger avant que son père ne prenne la souris, trois
  exposés dont un seul est bon, un faux bulletin, et sa page perso à remettre en ligne par `ftp`.
- [ ] La soirée réseau du vendredi, chez Kévin.

### La page perso et les programmes à gagner

- [x] Le jeu, sans fin : visites, points, ajouts, améliorations, trophées,
  reconstruction de la page, publicités, saisons, amis qui viennent voir.
- [x] Bloqueur de fenêtres publicitaires d'Internet Explorer, avec sa barre
  d'informations, ses réglages et ses sites autorisés.
- [x] « Essayez-Moi » : une minute d'essai, licences, « Tout débloquer ».
- [x] Pixel, Casse-bureau, Aquarium et son écran de veille, Apesanteur, Cube, la
  démo Gratin, Zicamp et ses cinq habillages.
- [x] Inventaire de tout ce qu'il y a à essayer (`A-ESSAYER.md`), site « Astuces
  XP » qui coche tout seul, et tests qui refusent un oubli.
- [x] La disquette de Julien : KolibriOS démarre à la place de Windows, dans un
  émulateur, et les deux systèmes échangent des fichiers par le lecteur A:.

### Bureau et Explorateur

- [x] Rechercher : volet de recherche dans l'Explorateur, F3, menu Démarrer.
- [x] États de l'Explorateur : cadre de focus au clavier, sélection grise sans le focus,
  colonne triée ombrée, titres foncés des tâches propres au lieu, icônes de chaque tâche.
- [x] Lecteurs amovibles : disquettes, CD et clé USB à insérer et à éjecter,
  `Formater...`, nom de volume, disquette de démarrage, exécution automatique,
  Assistant Graver un CD, retrait en toute sécurité, `format`, `label` et `vol`.
- [x] « Personnaliser ce dossier » : modèle, image et icône ; images du dossier
  sur sa miniature.
- [x] Dossiers compressés et Assistant Extraction ; `Nouveau > Raccourci`, Assistant
  Nettoyage du Bureau, `Envoyer vers` complet.
- [x] Copies : question avant de remplacer, fenêtre « Copie... » sur un disque
  lent, glisser au bouton droit.
- [x] Mes documents récents dans le menu Démarrer.
- [x] Renommer par un second clic lent sur le nom.
- [x] Colonnes de la vue Détails redimensionnables.
- [x] Centre d'aide et de support.
- [x] « À propos de Windows » (`winver`).
- [x] Écran bleu que l'on quitte par une touche.

- [x] Assistant Recherche : le chien ou l'enchanteur, que l'on peut renvoyer.
- [x] Icônes redessinées avec le relief de XP là où il n'en existait pas de fichier.
- [x] Passe au pixel près sur de vraies captures : lettres en points, cadres, barres, menus,
  Explorateur, boîtes Ouvrir, Police et Couleurs, accueil, arrêt, Lecteur 8, Outlook Express,
  Centre d'aide, matière grise du modèle Argent.
- [x] Netteté : chaque icône à une taille qui existe sur le CD, lettres jamais à cheval sur deux
  pixels, fenêtres animées par leur seule barre de titre.

### Simulé, par nature

Un onglet de navigateur n'imprime pas sur une vraie imprimante, n'envoie pas de
courrier et ne met rien à jour : ces programmes font leur travail à l'intérieur
du PC simulé.

## Fait

**Démarrage et session** (`src/App.tsx`, `src/components/templates/`)

- BIOS sur Canvas 2D : POST, test mémoire, CMOS Setup au clavier et à la
  souris, réglages et mots de passe conservés ; écran de démarrage de XP.
- Ouverture de session avec mot de passe et indication, changement
  d'utilisateur qui garde les programmes ouverts, mise en veille, arrêt,
  redémarrage, écran bleu quand on termine un processus critique.

**Bureau et fenêtres** (`src/components/`, `src/common/stores/`)

- Fenêtres : déplacement borné à la zone de travail, 8 poignées, réduction et
  agrandissement animés comme sous XP (la barre de titre file, la fenêtre suit d'un coup), cascade et mosaïque, clavier.
- Barre des tâches : lancement rapide, boutons groupés, volume, horloge,
  masquage automatique, propriétés.
- Bureau : sélection au rectangle, glisser-déposer, clavier, annulation,
  modèles de couleurs bleu, olive et argent, papiers peints, écrans de veille.

**Disque virtuel** (`src/common/fs/`) : fichiers texte et images, Corbeille,
attributs, annulation, conservé dans une base IndexedDB et complété quand une
nouvelle version ajoute des fichiers.

**Apparence** : états de survol, d'appui, de focus et désactivés de XP sur les
contrôles partagés (`src/styles/controls.css`), info-bulles jaunes, trois modèles de
couleurs jusqu'aux ascenseurs, cadres et matière des fenêtres en variables
(`src/styles/frames.css`, `src/styles/schemes/`), images de Luna, icônes et sons
lus sur un CD de Windows XP par `tools/xp-assets/`. Listes déroulantes de XP
(`src/components/atoms/Select/`) et ascenseurs de XP dans tous les navigateurs
(`src/common/scrollbars/`) à la place de ceux du navigateur. Marges des fenêtres de
réglages relevées au pixel sur des captures ; Propriétés système, Pare-feu, Mises à jour
automatiques et Ajout/Suppression de programmes placés d'après les ressources du CD
(`src/components/organisms/DialogPage/`). Petites lettres en points, comme sous XP, et polices douces
avec ClearType (`src/assets/fonts/README.md`).

**Applications** (`src/apps/`)

- Explorateur (cinq vues, arborescence, tâches, recherche, options des dossiers), Panneau
  de configuration (catégories et classique), Affichage, Date et heure, Sons,
  Options régionales, Système, Ajout/Suppression de programmes, Comptes
  d'utilisateurs.
- Bloc-notes, WordPad, Paint, Calculatrice (standard et scientifique), Aperçu
  des images, Lecteur Windows Media, Invite de commandes, Internet Explorer.
- Démineur et jeux de cartes et de plateau, Gestionnaire des tâches, Centre d'aide
  et de support.
- Outlook Express, Messenger, Movie Maker, outils système et d'administration.

**Outillage** : interface entièrement en français et en anglais (un test
compare les deux), tests Vitest de la logique, tests Playwright du site
construit sur ordinateur et sur téléphone, CI GitHub Actions.

## Limites connues

- Les mots de passe des comptes sont un décor : ils sont gardés en clair dans
  le `localStorage` du navigateur.
- Le disque virtuel s'arrête à la place que le navigateur accorde au site ; une
  bulle prévient quand elle vient à manquer.
- WordPad retient tous les taquets de tabulation, mais n'aligne le texte que sur
  un pas régulier, celui du premier : le navigateur ne connaît rien d'autre.
- La Loupe recouvre le Bureau au lieu de réduire la zone de travail.
- Quand la session de SALON change d'écran, le Bloc-notes, WordPad, Paint,
  l'Invite de commandes, l'Explorateur et Internet Explorer se retrouvent où ils
  en étaient ; les autres programmes se rouvrent au début (une partie en cours ou
  un message pas encore envoyé est perdu).
- Restent grisés : Collage spécial et Liaisons (WordPad), Autorisations
  (Registre), Ajouter un Favori réseau (Explorateur), Travailler hors connexion
  (Internet Explorer).
- Une vraie page d'époque vient d'un autre site : la barre d'adresses n'y suit pas les
  liens, et le clic droit y ouvre le menu du vrai navigateur. Ses recherches et ses
  formulaires ne marchent pas, le menu d'une page en cadres reste souvent sans effet
  (Internet Explorer propose alors le vrai navigateur), et certaines pages sont
  incomplètes. L'archive est lente, et refuse un moment qui la sollicite trop.
- Les bruits de la machine sont calculés, sans enregistrement : ils évoquent un vrai PC
  sans en copier un.
- Le build affiche des avertissements de dépréciation de Sass.

## Ajouter une application

Son code dans `src/apps/<Nom>/main.tsx` (un `AppImplementation`), puis une
entrée dans `src/apps/registry.ts` : elle se lance alors depuis Exécuter, et
apparaît sur le bureau ou dans le menu Démarrer si l'entrée le déclare. Il lui
faut aussi sa fiche dans `A-ESSAYER.md` et `A-ESSAYER.en.md` : un test la réclame.
