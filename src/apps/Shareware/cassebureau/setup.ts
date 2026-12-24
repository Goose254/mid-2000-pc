import type { NativeSetup } from '../native';

const cassebureau: NativeSetup = {
  name: { fr: 'Casse-bureau', en: 'Desk Smasher' },
  publisher: 'Sandrine Kowalczyk',
  description: { fr: "De quoi passer ses nerfs sur l'écran", en: 'Take it out on the screen' },
  exe: 'casse.exe',
  setup: {
    folder: 'Casse-bureau',
    licence: {
      fr: `Casse-bureau 2.0 - (c) 2005 Sandrine Kowalczyk

Vous pouvez essayer Casse-bureau une minute, autant de fois que vous
voulez. Ensuite, il lui faut sa licence.

Le programme casse l'image de votre écran. Si vous cassez l'écran
lui-même, ce n'est plus mon programme, c'est vous.

Aucune garantie. J'en ai lu trop au téléphone pour en écrire une.`,
      en: `Desk Smasher 2.0 - (c) 2005 Sandrine Kowalczyk

You can try Desk Smasher for one minute, as many times as you like.
After that it needs its license.

The program breaks the picture on your screen. If you break the screen
itself, that is no longer my program, that is you.

No warranty. I read too many of them over the phone to write one.`,
    },
    readme: {
      fr: `CASSE-BUREAU 2.0

J'ai répondu pendant six ans au téléphone d'un service après-vente. Le
soir, j'ouvrais ce programme. Je vous le prête.

Les outils, avec les touches 1 à 6, la molette ou le clic droit :

  1  Marteau. Deux coups au même endroit, et le morceau tombe.
  2  Tronçonneuse. Faites le tour d'une fenêtre, elle part entière.
  3  Lance-flammes. Ça noircit, puis ça perce, puis ça monte.
  4  Termites. Elles commencent par les icônes.
  5  Peinture. Ça coule, c'est normal.
  6  Éponge. Elle efface tout, même les trous. Je n'ai pas d'explication.

Espace range la caisse à outils. Échap remet l'écran à neuf et vous donne
le devis.

Derrière l'écran, j'ai laissé neuf choses que j'ai vraiment trouvées dans
des PC de clients. Il faut casser pour les voir.

Vos fenêtres ne risquent rien. Votre souris, si : j'en ai usé trois.

Sandrine`,
      en: `DESK SMASHER 2.0

I answered the phone for a customer service department for six years. In
the evening, I opened this program. You can borrow it.

The tools, with keys 1 to 6, the mouse wheel or the right button:

  1  Hammer. Hit the same spot twice, and the piece falls off.
  2  Chainsaw. Go all the way around a window, it leaves in one piece.
  3  Flamethrower. It turns black, then it burns through, then it climbs.
  4  Termites. They start with the icons.
  5  Paint. It drips, that is normal.
  6  Sponge. It wipes off everything, even the holes. I cannot explain it.

Space puts the toolbox away. Esc makes the screen like new and gives you
the estimate.

Behind the screen, I left nine things that I really found inside
customers' PCs. You have to break it to see them.

Your windows are safe. Your mouse is not: I wore out three.

Sandrine`,
    },
  },
};

export default cassebureau;
