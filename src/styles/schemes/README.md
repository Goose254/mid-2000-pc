# Styles visuels

`olive` et `silver` viennent du CD de Windows XP (`tools/xp-assets/build.py`). Les
autres feuilles sont tirées de fichiers `.msstyles` par `tools/xp-assets/styles.py`,
avec les images `src/assets/pictures/control-panel-*.png`. Elles contiennent les
dessins d'origine : **aucune n'est sous la licence MIT du projet**.

| Feuille | Style | Auteur | Droits |
| --- | --- | --- | --- |
| `royale` | Royale (Media Center style), 2004-2005 | Microsoft | tous droits réservés |
| `noir` | Royale Noir, jamais publié, sorti de chez Microsoft par une fuite en 2006 | Microsoft | tous droits réservés |
| `zune` | Zune Style, 2006 | Microsoft | tous droits réservés |
| `embedded` | Embedded Style | Microsoft | tous droits réservés |
| `inspirat-aqua`, `inspirat-graphite`, `inspirat-typha` | Luna Inspirat, 7 novembre 2008 | krosavcheg | « Feel free to modify, port, redistribute » |

Les styles de Microsoft n'ont pas de licence de redistribution connue : ils sont ici,
comme Luna, en hommage et sans but commercial. L'autorisation de krosavcheg est
recopiée par la personne qui a déposé l'archive ; la page d'origine n'a pas pu être
relue.

## Archives d'origine

Elles ne sont pas dans le dépôt.

- Styles de Microsoft : <https://archive.org/download/xp-themes_202008/XP_Themes.zip>
- Luna Inspirat : <https://archive.org/details/luna_inspirat_vs>

Ni les polices (Segoe UI, Candara) ni les fonds d'écran de l'archive de Luna Inspirat
n'ont été repris.

## Refaire les feuilles

```bash
# <dossier> contient Royale, Royale Noir, Zune, Embedded et Luna Inspirat, décompressés
python -I tools/xp-assets/styles.py <dossier>
```
