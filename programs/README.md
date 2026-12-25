# Programmes en Rust du PC simulé

Chaque dossier contient un programme écrit en Rust, compilé en WebAssembly. Le
résultat est un vrai fichier `.exe` du disque virtuel : on le télécharge sur
« Essayez-Moi » (`www.essayez-moi.pc`), on l'installe, on le copie, on le
supprime. Il tourne à part, dans son propre Web Worker : s'il se bloque ou
plante, le reste de Windows continue.

| Dossier     | Programme                                                          |
| ----------- | ------------------------------------------------------------------ |
| `sdk`       | `xp`, la bibliothèque commune : fenêtre, contrôles, dessin, disque |
| `rondepi`   | Rondépi, qui dessine des ronds dans les blés                       |
| `souffrepc` | SouffrePC, qui mesure le PC et le maltraite                        |
| `doom`      | DOOM Shareware, en C et sous GPL : voir [son dossier](doom/README.md) |

## Compiler

Les fichiers compilés sont versionnés dans `src/apps/Programs/wasm` : sans
toucher à un programme, on n'a pas besoin de Rust.

```bash
# Une fois
rustup target add wasm32-unknown-unknown

# Recompiler tous les programmes
npm run programs

# Vérifier que les fichiers versionnés sont à jour
npm run programs -- --check
```

Avec la même version de Rust (notée dans `catalog.json`) et le même système, on
obtient les mêmes octets, quel que soit le dossier. Aucun programme n'utilise de
bibliothèque extérieure.

## Ajouter un programme

1. Copier `souffrepc` sous un autre nom et l'ajouter à `members` dans
   `Cargo.toml`. Le nom du dossier, celui de `Cargo.toml` et `id` sont les mêmes,
   en minuscules et sans tiret. Lancer une fois `cargo build` dans `programs`,
   pour mettre `Cargo.lock` à jour.
2. Remplir ses fichiers :
   - `program.json` : nom, version, auteur, nom du `.exe`, dossier proposé, et
     `opens` s'il a ses propres documents ;
   - `icon.svg` : l'icône, dans un carré de 48 ;
   - `licence.fr.txt`, `licence.en.txt`, `lisezmoi.fr.txt`, `lisezmoi.en.txt`.
3. Écrire `src/lib.rs`, puis lancer `npm run programs`.
4. Ajouter sa page au site : `shareware-<id>.html` dans
   `src/apps/InternetExplorer/pages/fr` et `pages/en`, son adresse dans
   `src/apps/InternetExplorer/sites.ts`, un lien sur la page `shareware`, et une
   capture `src/apps/Programs/shots/<id>.png`. Le lien de téléchargement est
   `http://www.essayez-moi.pc/fichiers/<fichier d'installation>`. Dans la page,
   `{{<id>Size}}`, `{{<id>Version}}` et `{{<id>Shot}}` se remplissent seuls.

L'installation, la désinstallation, le menu Démarrer, le Gestionnaire des tâches
et les associations de fichiers n'ont rien à connaître du nouveau programme.

## Écrire un programme

```rust
use xp::*;

const HELLO: u32 = 1;

struct Bonjour;

impl Program for Bonjour {
    fn start(_document: &str) -> Self {
        window(tr("Bonjour", "Hello"), 200, 60);
        control(HELLO, Kind::Button, (50, 18, 100, 23), tr("Saluer", "Say hello"));
        Bonjour
    }

    fn event(&mut self, event: Event) {
        match event {
            Event::Click(HELLO) => message(0, Icon::Info, Buttons::Ok, tr("Salut !", "Hi!")),
            Event::Close => quit(),
            _ => {}
        }
    }
}

xp::program!(Bonjour);
```

Tout est décrit dans `sdk/src/lib.rs`. À savoir :

- **Rien n'attend.** `message`, `choose_open` ou `read_file` rendent la main tout
  de suite ; la réponse arrive plus tard dans `event`, avec le même numéro.
- **`Close` n'est qu'une demande.** Le programme ferme avec `quit()`, ou pose
  d'abord sa question.
- **Un long calcul bloque pour de vrai.** Au bout de cinq secondes, Windows écrit
  « Ne répond pas ». Pour rester vivant, découper le travail avec `set_timer`.
- **Un `panic!` est un plantage**, comme une division par zéro : boîte d'erreur,
  puis une ligne dans l'Observateur d'événements.
- **Les réglages** (`setting`, `set_setting`) vont dans un `.ini` à côté du
  programme.
- Un programme dispose de 256 Mo au plus, et sa fenêtre garde sa taille.

## Programmes sans code WebAssembly

Certains programmes d'« Essayez-Moi » agissent sur le Bureau lui-même (Pixel,
Casse-bureau, Cube...), ce qu'un module isolé ne peut pas faire. Leur `.exe` est
fabriqué au moment du téléchargement, sans code : une section `xp.native` nomme le
dossier de `src/apps/Shareware` à lancer. Pour en ajouter un : une ligne dans
`catalog.ts`, une icône dans `icons`, un dossier avec `setup.ts` (nom, licence,
Lisez-moi) et `main.tsx` (un `NativeProgram`), puis sa page `shareware-<id>.html`.
Le lanceur, `run.tsx`, compte la minute d'essai et arrête tout.

`kolibrios` est à part : un système entier et son émulateur, repris tels quels
([origine et licences](kolibrios/README.md)). `npm run programs` n'y touche pas.

Un programme en C passe par `sdk/xp.h`, qui décrit aussi ce qui sert aux jeux :
images entières, touches enfoncées et relâchées, souris retenue, son, plein
écran, et fichier choisi sur le vrai ordinateur.

## De l'autre côté

`src/apps/Programs` joue le rôle de Windows : `exe` lit les fichiers, `runtime`
les fait tourner, `components` montre leurs fenêtres avec les contrôles du
simulateur, `setup` les installe et les retire. La fiche, l'icône, la licence et
le Lisez-moi sont rangés dans le `.wasm` lui-même, en sections « custom ».
