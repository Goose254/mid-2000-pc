# La disquette de Julien

[KolibriOS](https://kolibrios.org/), un vrai système d'exploitation, démarre dans
le PC simulé à la place de Windows. Il tourne dans
[v86](https://github.com/copy/v86), un émulateur de PC écrit pour le navigateur.
Rien ne part en ligne : la machine n'a pas de réseau.

L'outil qui écrit la disquette se télécharge sur `www.essayez-moi.pc/disquette`.
Le code du projet est dans `src/apps/Shareware/disquette`.

## Licences

**Ce dossier n'est pas sous licence MIT**, contrairement au reste du dépôt.
Chaque partie est reprise telle quelle et garde la sienne :

| Fichiers | Origine | Licence |
| --- | --- | --- |
| `kolibri.img` | KolibriOS 0.7.7.0+9283, image anglaise du 22 décembre 2026, commit [`07c49623`](https://git.kolibrios.org/KolibriOS/kolibrios/commit/07c49623291e9cfca42b12c48a2046bb0bd31e9a) | [GNU GPL 2](COPYING) |
| `v86/libv86.mjs`, `v86/v86.wasm` | v86, version « latest » du 24 décembre 2026 | [BSD à deux clauses](v86/LICENSE) |
| `seabios/seabios.bin`, `seabios/vgabios.bin` | [SeaBIOS](https://git.seabios.org/seabios.git) `rel-1.16.2`, construit par v86 (`bios/fetch-and-build-seabios.sh`) | [GNU LGPL 3](seabios/COPYING.LESSER), qui complète la [GPL 3](seabios/COPYING) |

Les sources de KolibriOS sont sur
[git.kolibrios.org](https://git.kolibrios.org/KolibriOS/kolibrios), l'image vient de
[builds.kolibrios.org](https://builds.kolibrios.org/en_US/). Ni l'équipe de
KolibriOS, ni celles de v86 et de SeaBIOS n'ont fait ou approuvé ce portage.

SHA-256 :

```
f2e4101e5a4f6862429bb2148ff2ea710fe207573a6ae2ad19d5a631092d08dd  kolibri.img
42362e3d403dcf11dfb973828091a89ce5fa456e735d25134365de91e2e4eb39  v86/libv86.mjs
c183d9f9852b91ea8ab44f95e8c1614d40aff8b5037067f3f3ac029e752cf7ff  v86/v86.wasm
73e3f359102e3a9982c35fce98eb7cd08f18303ac7f1ba6ebfbe6cdc1c244d98  seabios/seabios.bin
a4bc0d80cc3ca028c73dafa8fee396b8d054ce87ebd8abfbd31b06b437607880  seabios/vgabios.bin
```

## Ce que Julien change

`kolibri.img` n'est pas modifiée dans le dépôt. L'outil recopie son contenu sur la
disquette de la simulation, avec deux différences :

- `JULIEN.TXT`, son mode d'emploi ;
- `SETTINGS/ICON.INI` : deux icônes du Bureau visaient des jeux absents de cette
  image (`XONIX` et `KOSILKA`). Elles mènent maintenant à `GAMES/TANKS` et à
  `JULIEN.TXT`.

## Comment ça marche

La disquette de la simulation reste un arbre de fichiers, que l'Explorateur
montre et modifie. `src/common/fs/fat12.ts` en fait une image au démarrage, et
relit cette image quand KolibriOS y a écrit. Un programme de KolibriOS n'est gardé
sur le disque virtuel que par son nom (`builtin:kolibri/GAMES/TETRIS/1137`) : ses
octets viennent de `kolibri.img`. Toutes les disquettes passent par là, donc
KolibriOS lit aussi « Exposé », et Windows lit ce que KolibriOS y laisse.

| Fichier | Rôle |
| --- | --- |
| `Writer.tsx`, `Disc.tsx` | l'outil sous Windows, et la disquette qui se remplit |
| `floppy.ts` | l'arbre de la simulation devient une image, et inversement |
| `session.ts` | le lecteur A: partagé, éjecté ou changé en marche |
| `machine.ts` | l'émulateur : horloge, arrêt, redémarrage, souris, vitesse du lecteur |
| `keyboard.ts` | la touche américaine qui donne la lettre tapée |
| `Kolibri.tsx` | l'écran, et la minute d'essai |

La souris de KolibriOS est relative. Pour que son pointeur suive la vraie souris
sans la capturer, `machine.ts` écrit sa position là où le noyau la range
(`0x4F36A`). **Cette adresse dépend de l'image** : avec une autre version de
KolibriOS, il faut la retrouver, en poussant la souris dans deux coins et en
comparant la mémoire.

## Limites

Pas de réseau, et le système est en anglais. KolibriOS vit en mémoire : ce que
l'on y change s'efface à l'arrêt, sauf les fichiers copiés sur la disquette
(« Floppy disk »). Un nom de fichier accentué s'y affiche avec un tiret bas.
