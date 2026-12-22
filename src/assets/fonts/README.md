# Polices embarquées

Tahoma et Trebuchet MS appartiennent à Microsoft : elles ne sont pas livrées avec le projet.
Quand le système les a, ce sont elles qui s'affichent. Sinon, `src/styles/fonts.css` se rabat sur :

| Fichier | Remplace | Licence |
| --- | --- | --- |
| `wine-tahoma.woff2` | Tahoma (mêmes chasses), du projet Wine | LGPL 2.1 (`WineTahoma-LICENSE.txt`) |
| `dejavu-sans-condensed-bold.woff2` | Tahoma gras | Bitstream Vera / DejaVu (`DejaVu-LICENSE.txt`) |
| `fira-sans-bold.woff2` | Trebuchet MS gras (barres de titre) | SIL OFL 1.1 (`FiraSans-LICENSE.txt`) |

Les deux premières sont réduites aux caractères latins et converties en WOFF2 avec `pyftsubset`
(fonttools), à partir du paquet Debian `fonts-wine` et du paquet npm `dejavu-fonts-ttf`.
