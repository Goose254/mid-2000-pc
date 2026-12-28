**Français** · [English](README.en.md)

# Mid-2000 PC

Un PC de 2004 sous Windows XP, reproduit dans le navigateur : le BIOS qui fait
son POST, l'écran de boot Windows XP, l'écran de bienvenue, puis un bureau
complet avec ses fenêtres, sa barre des tâches et son menu Démarrer.

**Démo en ligne : [https://mid-2000-pc.douay.me/](https://mid-2000-pc.douay.me/)**

![Capture d'écran](./screenshot.png)

## Fonctionnalités

- **Séquence de démarrage complète** : écran BIOS avec POST et test mémoire
  (beep inclus), écran de boot Windows XP, écran d'ouverture de session, écran
  de bienvenue avec le son de démarrage.
- **Votre bureau, ordinateur éteint** : à l'arrêt, on recule de l'écran et on voit la
  pièce, éclairée selon l'heure réelle. On y change le CD et la disquette, et le bouton
  de la tour ramène dans l'écran, jusqu'au BIOS.
- **BIOS Setup** : accessible avec la touche `Suppr` pendant le POST, au
  clavier et à la souris ; ses réglages sont conservés.
- **Une machine qui tombe en panne et se répare** : supprimer `hal.dll` ou
  `NTLDR` empêche Windows de démarrer. On choisit le lecteur avec `F12` et les
  options de Windows avec `F8` ; la façade du PC reçoit la disquette ou le CD.
  Une disquette MS-DOS ouvre un vrai `A:\>` ; le CD de Windows contient la
  Console de récupération et l'installation complète, du partitionnement en
  mode texte à « Qui va utiliser cet ordinateur ? ».
- **Bureau Windows XP** : icônes à glisser, fenêtres redimensionnables,
  réduction animée, cascade et mosaïque, barre des tâches qui se regroupe et se
  masque, menu Démarrer avec les documents récents, thèmes bleu, olive et
  argent, papiers peints et écrans de veille.
- **Explorateur** : cinq vues, arborescence, volet des tâches, glisser-déposer,
  annulation, Corbeille, propriétés, options des dossiers, « Personnaliser ce
  dossier », dossiers compressés et Assistant Recherche, le tout sur un disque
  virtuel conservé dans le navigateur.
- **Disquette, CD et clé USB** : des disques à insérer et à éjecter, formatage,
  exécution automatique, gravure de CD, retrait en toute sécurité.
- **Les bruits de la machine** : un ventilateur qui monte quand on travaille, un disque
  dur qui gratte quand on ouvre un programme ou qu'on défragmente, le lecteur de
  disquettes, le tiroir du CD, et le portable posé près des enceintes qui crépite avant
  certains messages. Tout est calculé ; « Sons et périphériques audio » les règle ou les coupe.
- **Accessoires** : Bloc-notes, WordPad (documents RTF), Paint, Calculatrice
  standard et scientifique, Aperçu des images, Lecteur Windows Media et ses
  visualisations, Windows Movie Maker, Magnétophone, Table des caractères,
  Loupe, Clavier visuel, Gestionnaire de l'Album, Numéroteur téléphonique,
  Connexion Bureau à distance, invite de commandes (`dir`, `copy`, `tree`,
  fichiers `.bat`). Les documents s'impriment, avec mise en page et aperçu.
- **Les ordinateurs de la maison** : ce programme, sur le Bureau, ouvre chacun des
  autres PC dans un nouvel onglet, dit lesquels sont allumés et ramène à leur onglet.
- **Un deuxième PC, SALON** : le site ouvert dans un deuxième onglet est un autre
  ordinateur, avec son disque et ses comptes. Les deux se partagent des dossiers
  (`\\SALON`, lecteurs réseau, onglet « Partage ») et se parlent lettre par
  lettre dans « Conversation » (`winchat`). On lui envoie un message
  (`net send`), on l'éteint d'ici (`shutdown -s -m \\SALON`), et le Bureau à
  distance montre son vrai bureau, programmes en cours compris.
- **Internet Explorer** : un petit Web d'époque livré avec le PC, historique,
  favoris, téléchargements vers le disque virtuel, options de sécurité, bloqueur de
  fenêtres publicitaires.
- **Le vrai Web de 2005** : une vraie adresse montre la page telle qu'elle était, le
  même jour en 2005, d'après la Wayback Machine d'archive.org. L'horloge du PC réglée
  sur 1999 donne le Web de 1999.
- **L'écran et les pilotes** : la résolution, les couleurs et la fréquence
  s'appliquent à tout le site. Les pilotes viennent de Pilotes.pc ou d'un CD ; un
  mauvais arrête Windows, que le mode sans échec répare.
- **De vrais programmes à installer** : le site « Essayez-Moi » propose des
  partagiciels écrits en Rust pour ce projet. On télécharge, on installe, on
  désinstalle ; chacun tourne à part, peut ne plus répondre ou planter, et se
  termine depuis le Gestionnaire des tâches.
- **DOOM** : le premier épisode, à télécharger au même endroit. Clavier, souris,
  musique, parties enregistrées sur le disque virtuel et plein écran. Qui possède
  le jeu complet peut y ajouter son fichier de niveaux : il reste dans le navigateur.
- **Votre page perso** : un jeu sans fin dans Internet Explorer, à la manière de
  Cookie Clicker. Les visites rapportent des points, qui achètent des étoiles qui
  tournent, un livre d'or ou un webring ; la page se remplit et le monde arrive.
  Ce qu'on essaie dans Windows y est publié, et l'aide à grandir.
- **Sept programmes à y gagner** : Pixel, une chatte qui vit sur le Bureau,
  Casse-bureau, Aquarium, Apesanteur, Cube et ses quatre bureaux, la démo Gratin,
  et Zicamp, le lecteur à skins. Chacun s'essaie une minute, autant de fois qu'on
  veut. « Tout débloquer », sur leur site ou avec `?tout=1` dans l'adresse, les
  donne tous sans jouer. Rien de ce que contient Windows n'est verrouillé.
- **La disquette de Julien** : un autre système, pour de vrai. Un outil l'écrit, le
  PC redémarre dessus, et KolibriOS prend la place de Windows avec son bureau et
  ses vingt-cinq jeux. On change la disquette par la façade du PC, et les deux
  systèmes s'y laissent des fichiers.
- **L'ordinateur de Mamie Josette** : elle écrit que son PC ne marche plus. Un bouton
  de sa lettre l'ouvre dans un nouvel onglet ; sa tour attend aussi à côté de la vôtre,
  une fois le vôtre éteint. On le répare avec les outils de Windows : mode sans échec,
  Gestionnaire de périphériques, `msconfig`, Registre, Restauration du système. Aucune
  liste ne dit quoi faire : on rend l'ordinateur, et elle répond par courrier.
- **L'ordinateur de Kévin** : son père rentre dans vingt minutes et va le vérifier. On
  s'assoit à sa place, on range, puis on regarde la souris bouger toute seule : son père
  ouvre les vrais menus et tombe sur ce qu'on a oublié. La fin dépend de l'état du disque.
  Sa page perso est là aussi : on la modifie dans le Bloc-notes et on l'envoie par `ftp`.
- **Que faire ici ?** [A-ESSAYER.md](A-ESSAYER.md) dit, pour chaque chose à
  essayer, où aller, quoi faire et ce qui se passe. Le site « Astuces XP » du
  simulateur montre le même inventaire et coche ce qui a été essayé.
- **Courrier et messagerie** : Outlook Express, Carnet d'adresses et Windows
  Messenger, avec des correspondants qui vivent dans le PC.
- **Jeux** : Démineur, Solitaire, FreeCell, Spider Solitaire, Dame de Pique,
  Reversi, Dames, Atout Pique et Backgammon, et « Gros Temps », un flipper
  original créé pour ce projet.
- **Système** : Gestionnaire des tâches, Panneau de configuration (Affichage,
  Sons, Souris, Alimentation, Réseau, Imprimantes, Comptes d'utilisateurs...),
  outils d'administration (Services, Gestionnaire de périphériques,
  Observateur d'événements), Éditeur du Registre, `msconfig` et mode sans
  échec, Défragmenteur, Restauration du système, Tâches planifiées, Analyseur
  de performances, Outil de diagnostic DirectX, Centre d'aide et de support, et un écran bleu si l'on termine
  le mauvais processus. Terminer `explorer.exe` emporte le Bureau et la barre des
  tâches, jusqu'à ce qu'on le relance.
- **Session et arrêt** : mots de passe, changement rapide d'utilisateur, mise
  en veille, fermeture de session, arrêt et redémarrage.

Ce qui reste à faire et les limites connues sont listés dans
[ROADMAP.md](ROADMAP.md).

## Internationalisation

Toute l'interface existe en français et en anglais ; un test vérifie que les
deux catalogues disent la même chose. La langue du navigateur est détectée, et
les Options régionales du Panneau de configuration permettent d'en changer. Le
BIOS, son Setup et l'écran bleu restent en anglais, comme sur une vraie machine.

## Architecture

```
src/
├── App.tsx            machine à états du démarrage (BIOS → boot → session → bureau)
├── apps/              une application par dossier (Explorer, Paint, WordPad,
│   │                  InternetExplorer, Solitaire...)
│   └── registry.ts    registre central : la fiche de chaque application
├── common/
│   ├── boot/          amorçage, pannes et installation de Windows
│   ├── stores/        état global Zustand (fenêtres, applications, session, comptes...)
│   ├── fs/            système de fichiers virtuel et ses tests
│   ├── machine/       bruits du ventilateur, du disque et du téléphone
│   ├── types/         types partagés (AppTemplate, WindowInfo)
│   ├── constants/     constantes de mise en page (hauteur de la barre des tâches)
│   └── i18n/          catalogues fr / en
├── components/        composants du shell : atoms, molecules, organisms, templates
└── i18n.ts            initialisation d'i18next
programs/              programmes en Rust, et DOOM en C, compilés en WebAssembly ; KolibriOS
```

**Du démarrage au bureau.** `src/App.tsx` tient une machine à états
(`BootStage`) : `bios` → `boot` → `windows-boot` → `logon` → `windows-splash-screen` →
`desktop`, plus `bios-setup`, `logoff`, `shutting-down`, `poweroff` et `bsod`.
`boot` suit l'ordre des lecteurs du BIOS (`src/common/boot/bootTarget.ts`) : une
disquette mène à `dos`, le CD à `setup` puis `recovery`, le disque à Windows ou à
un message de panne. L'installation (`src/common/boot/install.ts`) écrit le nouveau
disque, recharge la page et reprend par `graphical-setup` et `first-run`.
Chaque écran est un composant de `src/components/templates/` ; ceux du
démarrage signalent leur fin par un callback. Les écrans BIOS, BIOS Setup, boot et écran bleu sont dessinés
sur un `<canvas>` 2D, mis à l'échelle de la fenêtre par
`src/components/wrapper/Display.tsx`. Les demandes venues du bureau (fermer la
session, arrêter, redémarrer, écran bleu) passent par
`src/common/stores/systemStore.ts`, que `App.tsx` observe ; le redémarrage
revient au BIOS sans recharger la page.

**Gestionnaire de fenêtres.** `src/common/stores/windowsStore.ts` détient la
liste des fenêtres (`WindowInfo` : position, taille, ordre d'empilement, état
réduit / agrandi, contenu React) et les actions qui la modifient : ouvrir,
fermer, mettre au premier plan, déplacer, redimensionner, réduire, agrandir.
Le bureau (`src/components/templates/Desktop/Desktop.tsx`) affiche une
`Window` par entrée ; la barre des tâches lit le même store.

**Modèle d'application et registre.** Une application est décrite en deux
moitiés (`src/common/types/appTemplate.ts`). Sa fiche (`AppManifest` :
identifiant comme `notepad.exe`, nom, icônes, `multiInstance`, taille de
fenêtre par défaut) est écrite une seule fois dans le registre central,
`src/apps/registry.ts`, avec ses noms d'exécutable et les endroits où elle
apparaît (icônes du bureau, entrées du menu Démarrer). Son code
(`AppImplementation`, exporté par le `main.tsx` de son dossier) fournit le
composant `MainWindow`, une icône de zone de notification facultative et une
fonction `init(pid, args)` qui ouvre la fenêtre et renvoie un contrôleur
(`killInstance`). Le bureau, le menu Démarrer et la boîte Exécuter lisent le
registre et n'importent aucune application ; Exécuter y cherche le nom saisi
sans tenir compte de la casse.

**Chargement à la demande.** Le registre ne référence le code d'une
application que par un `import()` dynamique : Vite en fait un fichier séparé,
téléchargé au premier lancement. Le JavaScript initial ne contient que le
démarrage, le bureau, le gestionnaire de fenêtres et les fiches du registre.
`launchApp(id, args)` de `src/common/stores/appsStore.ts` charge le code, puis
appelle `startApp`, qui attribue le `pid`, appelle `init` et garde la liste
des instances sur laquelle s'appuie le Gestionnaire des tâches. La fenêtre
n'est ouverte qu'une fois le code et ses styles arrivés ; en attendant, le
bureau affiche le curseur « flèche + sablier » de Windows XP. Si un fichier du
démarrage n'arrive pas, la page resterait vide : un script écrit dans `index.html`
la recharge, deux fois au plus, puis affiche un message. Plus tard, Windows annonce
le fichier manquant (`MissingFile.tsx`), parce que le site a changé de version ou que
la connexion a flanché ; le prochain redémarrage du PC recharge la page.

**Système de fichiers virtuel.** `src/common/fs/` modélise le lecteur `C:`
comme un arbre de dossiers et de fichiers, avec une Corbeille, et les lecteurs
`A:`, `D:` et `E:` comme des disques que l'on insère (`media.ts`). Le store
`useFsStore` expose une API proche d'un vrai système de fichiers (`stat`,
`readDir`, `readFile`, `writeFile`, `mkdir`, `rename`, `move`, `copy`,
`remove`...). Chaque modification est appliquée sur une copie puis enregistrée
dans une base IndexedDB (`diskStorage.ts`) ; au premier lancement, une
arborescence initiale est créée. L'Explorateur et tous les programmes qui
ouvrent un document s'appuient dessus.

**Programmes en Rust.** `src/apps/Programs` lance des modules WebAssembly posés
sur le disque virtuel, chacun dans son Web Worker, et affiche leurs contrôles
avec les composants du simulateur. Les `.wasm` sont versionnés : Rust ne sert
qu'à les refaire (`npm run programs`). Pour en écrire un, voir
[programs/README.md](programs/README.md). DOOM est à part, avec son origine et sa
licence : [programs/doom/README.md](programs/doom/README.md).

**Page perso et programmes à gagner.** `src/apps/HomePage/engine` contient tout le
jeu (prix, visites, améliorations, trophées) sans rien d'affiché ; `store.ts` le
fait avancer tant qu'une fenêtre montre la page, et `components` la dessine.
`src/apps/Shareware` range les programmes : leur `.exe` ne fait que nommer un
dossier, chargé au lancement. Seuls ces deux dossiers connaissent les licences ; un
test vérifie que Windows n'en dépend nulle part.

**Le vrai Web.** Le Web de la simulation est tout entier en `.pc` ; une autre adresse
en `http` va à la Wayback Machine (`src/apps/InternetExplorer/wayback.ts`), qui choisit
la copie la plus proche du jour de l'horloge. `ArchivedPage.tsx` la montre dans une
`iframe` privée de formulaires, de téléchargements et de fenêtres ; les scripts d'alors,
qui retardent tout, attendent un clic dans la barre jaune. Le navigateur ne dit
rien de ce qui s'y passe : le focus trahit les clics, et une étape ajoutée à son
historique empêche le bouton « précédent » de la souris de quitter la simulation. Les
tests répondent à la place d'archive.org.

**La disquette de Julien.** KolibriOS tourne dans v86, un émulateur de PC. La
disquette reste un arbre de fichiers comme les autres ; `src/common/fs/fat12.ts` en
fait une vraie image au démarrage, puis relit ce que KolibriOS y a écrit. Origine,
licences et fonctionnement : [programs/kolibrios/README.md](programs/kolibrios/README.md).

**Les bruits de la machine.** `src/common/machine` décide d'abord quand la tête du
disque bouge et à quelle vitesse tourne le ventilateur (`disk.ts`, `fan.ts`,
`crackle.ts`, testés sans son), puis le fait entendre avec Web Audio (`synth.ts`).
Le disque virtuel et les programmes signalent leur travail d'une ligne (`activity.ts`) ;
un long travail s'annonce par `startWork`. `setMachineProfile('worn')` donne une
tour fatiguée. Rien ne sort avant le premier geste ni quand l'onglet est caché.

**Inventaire.** Une nouvelle fonctionnalité arrive avec sa fiche dans `A-ESSAYER.md`
et `A-ESSAYER.en.md`, et avec un appel à `tried('identifiant')` là où elle a lieu.
Les tests de `src/common/tips` échouent si un programme, une page du Web ou une
fiche a été oublié.

**Tests.** Vitest couvre la logique sans interface : système de fichiers,
fenêtres, registre, commandes, formats de documents, règles des jeux.
Playwright (`e2e/`) vérifie le site construit dans un vrai navigateur, sur
ordinateur et sur téléphone.

**Ce qui est conservé dans le navigateur.** Tout est local : le système de
fichiers dans une base IndexedDB (`src/common/fs/diskStorage.ts`), les comptes
d'utilisateurs, les réglages, l'historique et les scores dans le `localStorage`. Il n'y a ni
serveur ni compte en ligne. Une seule chose sort du navigateur, après accord : les
vraies adresses ouvertes dans Internet Explorer, demandées à archive.org. « Gestion du stockage local » (`stormgmt.msc`, dans
Outils système) montre chaque élément, l'exporte, le réimporte et le supprime ;
une nouvelle clé se déclare dans `src/apps/StorageManager/catalog.ts`.

**Les ordinateurs** (`src/common/network/`). Une page est PC-2005, SALON
(`?pc=salon`), celui de Mamie Josette (`?pc=josette`) ou celui de Kévin (`?pc=kevin`) ; un verrou du navigateur
(Web Locks) garantit qu'un seul écran fait marcher chacun. « Ordinateurs de la maison » (`src/apps/HomeComputers/`) lit ces
verrous pour savoir lesquels sont ouverts ; un nouvel ordinateur s'ajoute à `MACHINES`,
puis reçoit un nom, une description et une tour dans ce programme.

SALON a sa base IndexedDB et ses clés `salon/…`. Chacun lit les réglages de l'autre et lui dépose messages et demandes d'arrêt, annoncés par
l'événement `storage`. Les dossiers partagés de l'autre ont leur reflet dans
`fsStore` ; ce qu'on y change part à sa page par un `BroadcastChannel`, ou va
droit sur son disque, sous son verrou, si aucune page ne le montre. Le Bureau à distance est une `iframe` sur la page de
SALON : il range sa session (programmes, places, textes non enregistrés), rend
le verrou, et la rouvre de l'autre côté.

**Le PC de Mamie Josette.** `src/josette/prepare.ts` écrit son disque et ses réglages
avant le premier démarrage, avec les programmes indésirables de `src/apps/Junk/`. Ce
sont de vrais fichiers, de vraies valeurs `Run` et un vrai pilote : rien ne sait qu'on
répare. `verdict.ts` regarde l'état du PC au moment de le rendre, et `letters.ts` en
tire la lettre.

**Le PC de Kévin.** `src/kevin/` fonctionne pareil ; ce que les deux ont en commun est
dans `src/common/guests/`. À la fin du compte à rebours (`countdown.ts`), `verdict.ts`
lit l'état du PC, et l'issue est décidée. La scène (`father/`) ne fait que la jouer :
`hand.ts` envoie de vrais événements de souris aux vrais éléments de l'écran, et un
geste qui rate n'y change rien.

**La pièce.** `src/components/templates/Desk/` ne calcule rien en 3D : ce sont des photos
(`src/assets/desk/`), une par lumière et par cadrage, et des morceaux d'image posés
par-dessus pour ce qui change (tiroir, disques, voyants, tour de Mamie Josette).
`light.ts` choisit la lumière, `scene.json` dit où se trouve chaque objet. La scène 3D
est écrite en Python pour Blender dans `tools/desk/` ; `build.py` refait tout :

```bash
python tools/desk/build.py --blender "C:/Program Files/Blender Foundation/Blender 5.1/blender.exe"
```

**Images et sons d'origine.** Icônes, thème Luna, cartes, sons et personnages
viennent d'un CD de Windows XP, lus par `tools/xp-assets/` (Python) sans rien
installer ni exécuter du CD :

```bash
pip install pefile pillow
# E:/I386 : le CD, ou l'image ISO montée. ffmpeg convertit les sons longs.
python tools/xp-assets/build.py E:/I386
# Une partie seulement
python tools/xp-assets/build.py E:/I386 --only icons,theme
# Les programmes qui ont leur propre script
python tools/xp-assets/clipbook.py E:/I386
python tools/xp-assets/setup.py E:/I386
```

Les autres styles visuels (Royale, Royale Noir, Zune, Embedded, Luna Inspirat)
viennent de fichiers `.msstyles`, lus par `tools/xp-assets/styles.py` ; leur origine
et leurs droits sont dans [src/styles/schemes/README.md](src/styles/schemes/README.md).

Le résultat est dans `src/assets` et dans les feuilles `*-art.css` de
`src/styles` ; il est versionné, l'outil ne sert qu'à le refaire. L'image ISO
et les polices de Microsoft ne sont pas dans le dépôt.

## Stack technique

- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 6](https://vitejs.dev/)
- [Zustand](https://zustand-demo.pmnd.rs/) pour l'état global
- SCSS Modules
- [i18next](https://www.i18next.com/) / react-i18next (fr / en)
- Canvas 2D pour les écrans BIOS et de boot
- [Vitest](https://vitest.dev/) et [Playwright](https://playwright.dev/) pour les tests

## Installation

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement
npm run dev

# Vérifier le code
npm run lint

# Vérifier les types
npm run typecheck

# Lancer les tests
npm run test

# Lancer les tests dans un navigateur (après npm run build)
npm run test:e2e

# Construire pour la production
npm run build

# Prévisualiser le build de production
npm run preview
```

## Crédits

- Développé par [Vincent Douay](https://douay.me).
- Le Démineur est l'œuvre de mon frère [Florian Douay](https://florian.douay.me).
- Les vraies pages d'époque viennent de la [Wayback Machine](https://web.archive.org/)
  d'Internet Archive, sans lien avec ce projet.

## Disclaimer

Ce projet est un hommage nostalgique à Windows XP, réalisé pour le plaisir. Il
n'est **ni affilié à, ni sponsorisé, ni approuvé par Microsoft Corporation**.
Windows XP ainsi que ses éléments visuels et sonores (icônes, fond d'écran
Bliss, thème Luna, sons système, personnages, écrans de démarrage) sont des marques et des œuvres de
Microsoft Corporation, utilisés ici uniquement à titre d'hommage/parodie. Le
code source du projet est publié sous [licence MIT](LICENSE) ; les assets
évoquant Windows XP en sont exclus.

Les styles Royale, Royale Noir, Zune et Embedded sont aussi des œuvres de Microsoft ;
Luna Inspirat est une œuvre de krosavcheg. Aucun n'est sous licence MIT :
[origine et droits](src/styles/schemes/README.md).

DOOM est une œuvre et une marque de ses propriétaires, sans lien avec ce projet.
Son moteur (`programs/doom` et `src/apps/Programs/wasm/doom.wasm`) est sous
[licence GNU GPL 2](programs/doom/COPYING), et ses niveaux, ceux de la version
shareware, sous [la licence d'id Software](programs/doom/wad/copyright.txt).

KolibriOS, v86 et SeaBIOS (`programs/kolibrios`) sont des logiciels libres de leurs
auteurs, sans lien avec ce projet. Chacun garde sa licence :
[GNU GPL 2, BSD et GNU LGPL 3](programs/kolibrios/README.md).
