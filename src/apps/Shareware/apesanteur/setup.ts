import type { NativeSetup } from '../native';

const apesanteur: NativeSetup = {
  name: { fr: 'Apesanteur', en: 'Zero Gravity' },
  publisher: 'Nadège Talvard',
  description: { fr: 'Décroche les fenêtres et les icônes', en: 'Sets windows and icons adrift' },
  exe: 'apesanteur.exe',
  setup: {
    folder: 'Apesanteur',
    licence: {
      fr: `Apesanteur 0.9 - (c) 2005 Nadège Talvard

Vous pouvez essayer Apesanteur une minute, autant de fois que vous
voulez. Au bout de la minute, tout redescend. Tenez votre tasse.

Le programme ne déplace pas vraiment vos fenêtres : elles retrouvent leur
place à l'atterrissage, au pixel près. Pour le café, je ne garantis rien.

Version 0.9 : je n'ai pas osé écrire 1.0.`,
      en: `Zero Gravity 0.9 - (c) 2005 Nadège Talvard

You can try Zero Gravity for one minute, as many times as you like. When
the minute is up, everything comes back down. Hold on to your cup.

The program does not really move your windows: they get their place back
on landing, to the pixel. As for the coffee, I guarantee nothing.

Version 0.9: I did not dare to write 1.0.`,
    },
    readme: {
      fr: `APESANTEUR 0.9

J'ai écrit Rondépi en regardant un champ d'en haut. Celui-ci, je l'ai
écrit en regardant l'équipage de la station boire une boule de café.

- Une fenêtre se lance par sa barre de titre. Une icône, par où vous
  pouvez. Elles se cognent, et cognent les bords.
- Posez la souris sur une fenêtre : elle se calme et se remet droite. On
  peut donc travailler, si on y tient.
- Le poste de commande flotte aussi. C'est voulu, et je le regrette.
- Cinq endroits : la station, la Lune, la Terre, Jupiter, le plafond.
- Votre vrai écran n'est pas agrandi ? Attrapez la fenêtre du navigateur
  et secouez-la.
- Une fenêtre agrandie est vissée au mur.

Si vous renversez un café, il se met en boule. La souris le pousse, un
choc l'éclate, deux gouttes se rejoignent. Un clic, et vous le buvez.
Buvez tout avant d'atterrir.

Le voisin m'a demandé si c'était moi, pour ses poules. Non.

Nadège`,
      en: `ZERO GRAVITY 0.9

I wrote Rondépi while looking at a field from above. I wrote this one
while watching the crew of the station drink a ball of coffee.

- Throw a window by its title bar. Throw an icon any way you can. They
  bump into each other and into the edges.
- Rest the mouse on a window: it calms down and straightens up. So you can
  work, if you insist.
- The cockpit floats too. I meant it, and I regret it.
- Five places: the station, the Moon, Earth, Jupiter, the ceiling.
- Is your real screen not maximized? Grab the browser window and shake it.
- A maximized window is screwed to the wall.

If you spill a coffee, it turns into a ball. The mouse pushes it, a bump
bursts it, two drops join up. One click, and you drink it.
Drink it all before you land.

My neighbor asked if it was me, about his hens. No.

Nadège`,
    },
  },
};

export default apesanteur;
