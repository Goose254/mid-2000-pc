# DOOM Shareware dans le PC simulé

Le premier épisode de DOOM (id Software, 1993), compilé en WebAssembly. Il se
télécharge sur `www.essayez-moi.pc/doom`, s'installe et tourne comme les autres
programmes, dans son propre Web Worker.

## Licence

**Ce dossier et `src/apps/Programs/wasm/doom.wasm` ne sont pas sous licence
MIT**, contrairement au reste du dépôt :

- le code est sous [GNU GPL version 2](COPYING) ou ultérieure, y compris les
  fichiers de `port` écrits pour ce projet ;
- `wad/doom1.wad` appartient à id Software. Il se copie librement, sans le
  modifier et sans rien faire payer. Sa licence et la confirmation de John
  Carmack sont dans [wad/copyright.txt](wad/copyright.txt).

Le reste du site ne contient aucun code de Doom : il charge `doom.wasm` à la
demande et lui parle par messages, comme à n'importe quel programme.

DOOM est une marque de son propriétaire, qui n'a ni fait ni approuvé ce portage.

## D'où viennent les fichiers

| Dossier  | Origine                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `engine` | [doomgeneric](https://github.com/ozkl/doomgeneric), commit `e257a09527062bfb986b6e5e0780839b6cbd5b71`                        |
| `music`  | [Chocolate Doom](https://github.com/chocolate-doom/chocolate-doom) 3.1.0 : musique et puce Nuked OPL3                        |
| `wad`    | paquet Debian `doom-wad-shareware` 1.9.fixed-5 ; `doom1.wad` a pour SHA-1 `5b2e249b9c5133ec987b3ea77596381dc0d6bc1d`         |
| `port`   | écrit pour ce projet                                                                                                         |

Les fichiers d'origine sont tels quels, sauf une ligne de `engine/config.h`,
signalée sur place : sans ce changement, doomgeneric n'enregistre pas les
réglages. `i_video.c` et `i_input.c` de doomgeneric sont remplacés par ceux de
`port`, et les fichiers propres aux autres systèmes ne sont pas repris.

## Le portage

| Fichier     | Rôle                                                                         |
| ----------- | ---------------------------------------------------------------------------- |
| `main.c`    | la fenêtre, les menus, les fichiers et le rythme du jeu                      |
| `wad.c`     | vérifie un fichier de niveaux, et reconnaît le jeu qu'il contient              |
| `disk.c`    | un petit disque en mémoire sous la bibliothèque C, d'où partent les parties  |
| `i_video.c` | l'image de 320 × 200, étirée en 4:3 par la fenêtre                           |
| `i_input.c` | le clavier (par la place des touches, donc ZQSD ou WASD) et la souris        |
| `sound.c`   | les bruitages et la musique, mélangés à 44 100 Hz                            |

Le programme ne demande au site que les fonctions de `../sdk/xp.h`.

`doom1.wad` (4 Mo) n'est pas dans le `.exe` ni dans le navigateur : le disque
virtuel n'en garde que le nom et la taille, et ses octets viennent du site au
téléchargement, puis du cache.

## Les niveaux du jeu complet

Le menu Niveaux accepte le fichier d'un joueur qui possède le jeu : Doom,
Ultimate Doom, Doom II, TNT ou Plutonia, en version 1.9, 32 Mo au plus. Le
programme vérifie son en-tête et sa table avant de s'en servir. Le fichier va sur
le disque virtuel, dans IndexedDB : il n'est ni envoyé en ligne, ni gardé dans un
point de restauration. `levels.ini` retient le choix, et chaque jeu a ses propres
parties (`doomsav`, `doom1sv`, `doom2sv`, `tntsv`, `plutsv`).

**Aucun WAD du commerce n'entre dans ce dépôt**, ni dans les tests : ils en
fabriquent un faux, en mémoire, à partir du shareware.

## Compiler

Il faut [Emscripten](https://emscripten.org/), cherché dans le dossier `EMSDK`,
sinon dans `~/emsdk`. Sa version est notée dans
`src/apps/Programs/wasm/catalog.json`. Sans lui, `npm run programs` garde la
version déjà compilée.

## Limites

Un seul joueur : le code du jeu en réseau n'est pas repris. Pas de manette.
