import type { NativeSetup } from '../native';

const zicamp: NativeSetup = {
  name: { fr: 'Zicamp', en: 'Zicamp' },
  publisher: 'Maxime M.',
  description: { fr: 'Lecteur de musique', en: 'Music player' },
  exe: 'zicamp.exe',
  setup: {
    folder: 'Zicamp',
    licence: {
      fr: `LICENCE DE ZICAMP 5.0 - (c) 2005 Maxime M.

Merci d'avoir choisi Zicamp. Lisez cette notice en entier et gardez-la.

1. Ne plongez jamais Zicamp dans l'eau, même pour le nettoyer.
2. Ne laissez pas Zicamp sans surveillance quand il chauffe.
3. N'y introduisez pas de fourchette ni aucun objet en métal.
4. Videz le tiroir à miettes une fois par semaine.
5. Si une tartine reste coincée, débranchez Zicamp avant d'agir.

Sans licence, Zicamp s'arrête au bout d'une minute, comme sur thermostat 3.

(J'ai pris la notice dans le tiroir de la cuisine. C'était celle du
grille-pain. Elle fait plus sérieux que ce que j'avais écrit.)`,
      en: `ZICAMP 5.0 LICENSE - (c) 2005 Maxime M.

Thank you for choosing Zicamp. Read all of this leaflet and keep it.

1. Never put Zicamp in water, not even to clean it.
2. Do not leave Zicamp unattended while it is hot.
3. Do not put a fork or any metal object into it.
4. Empty the crumb tray once a week.
5. If a slice of bread gets stuck, unplug Zicamp before you act.

Without a license, Zicamp stops after one minute, as on setting 3.

(I found the leaflet in the kitchen drawer. It was the one for the
toaster. It looks more serious than what I had written.)`,
    },
    readme: {
      fr: `ZICAMP 5.0

C'est la première version. Je suis parti de 5 pour faire moins débutant.

Cinq habillages, clic droit sur le lecteur pour en changer :
- Gris : dessiné par moi, un point à la fois, pendant l'histoire-géo.
- L'autoradio de la Saxo : la façade s'enlève. Ne la perdez pas.
- La cassette de ma sœur : un crayon dans la bobine et ça rembobine.
- Le Minitel de Mamie Josette : elle veut bien, mais pas après 19 heures.
- Le lave-linge : posez-le bien à plat. Surtout si vous montez le son.

La liste et l'égaliseur se collent au lecteur et le suivent partout.
Lâchez vos fichiers dessus pour les écouter.

Touches, en bas à gauche du clavier : W précédent, X lecture, C pause,
V arrêt, B suivant. Les flèches avancent, reculent et règlent le son.

Si la musique va à l'envers, c'est que vous avez retourné la cassette.

Maxime

PS : non, il n'y a pas de barre d'outils dedans. Sophie vérifie.`,
      en: `ZICAMP 5.0

This is the first version. I started at 5 to look less like a beginner.

Five skins, right-click the player to change it:
- Gray: drawn by me, one dot at a time, during history class.
- The Saxo's car stereo: the front comes off. Do not lose it.
- My sister's tape: put a pencil in the reel and it rewinds.
- Grandma Josette's Minitel: she lets me, but not after 7 in the evening.
- The washing machine: set it down level. Even more if you turn it up.

The playlist and the equalizer stick to the player and follow it around.
Drop your files on it to listen to them.

Keys, bottom left of the keyboard: Z previous, X play, C pause, V stop,
B next. The arrows go forward, go back and set the volume.

If the music plays backwards, you have turned the tape over.

Maxime

PS: no, there is no toolbar in it. Sophie checks.`,
    },
  },
};

export default zicamp;
