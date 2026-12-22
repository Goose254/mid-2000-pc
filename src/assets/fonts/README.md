# Polices embarquées

Tahoma, Trebuchet MS et MS Sans Serif appartiennent à Microsoft : elles ne sont pas livrées avec
le projet.

Windows XP n'adoucissait pas ses petites tailles. Les polices `xp-*.woff2` reproduisent ces lettres
au point près : chacune ne sert qu'à la taille de son nom. `tools/pixel-fonts/build.py` les
reconstruit, puis `node tools/pixel-fonts/sharpen.mjs` les déclare « en couleurs » : c'est ce qui
empêche Edge et Chrome d'en adoucir les bords. `src/common/pixelText/` tient enfin chaque texte sur la
grille de l'écran : entre deux pixels, il redeviendrait flou.

| Fichier | Remplace | Licence |
| --- | --- | --- |
| `xp-tahoma-*.woff2` | Tahoma, dessins en points du projet Wine | LGPL 2.1 (`WineTahoma-LICENSE.txt`) |
| `xp-sans-11*.woff2` | MS Sans Serif (boîtes de dialogue), projet Wine | LGPL 2.1 (`WineTahoma-LICENSE.txt`) |
| `xp-title-13-bold.woff2` | Trebuchet MS gras (barres de titre), dessin du projet | MIT, comme le reste |
| `xp-console-12.woff2` | Lucida Console de l'invite de commandes, tirée de Perfect DOS VGA 437 | Celle de Perfect DOS VGA 437 (Zeh Fernando) |

Aux grandes tailles, et partout avec ClearType (Affichage > Apparence > Effets), les vraies polices
s'affichent quand le système les a. Sinon, `src/styles/fonts.css` se rabat sur :

| Fichier | Remplace | Licence |
| --- | --- | --- |
| `wine-tahoma.woff2` | Tahoma (mêmes chasses), du projet Wine | LGPL 2.1 (`WineTahoma-LICENSE.txt`) |
| `dejavu-sans-condensed-bold.woff2` | Tahoma gras | Bitstream Vera / DejaVu (`DejaVu-LICENSE.txt`) |
| `fira-sans-bold.woff2` | Trebuchet MS gras | SIL OFL 1.1 (`FiraSans-LICENSE.txt`) |

Les deux premières sont réduites aux caractères latins et converties en WOFF2 avec `pyftsubset`
(fonttools), à partir du paquet Debian `fonts-wine` et du paquet npm `dejavu-fonts-ttf`.
