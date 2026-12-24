import type { NativeSetup } from '../native';

const aquarium: NativeSetup = {
  name: { fr: 'Aquarium', en: 'Fish Tank' },
  publisher: 'Bastien',
  description: { fr: 'Un aquarium et son écran de veille', en: 'A fish tank and its screen saver' },
  exe: 'aquarium.exe',
  setup: {
    folder: 'Aquarium',
    licence: {
      fr: `Aquarium 1.1 - (c) 2005 Bastien

C'est moi qui l'ai fait. Je l'écris ici parce qu'on m'a déjà posé la
question sur le forum, et que je n'ai pas aimé le ton.

Sans licence, le bac reste ouvert une minute. En écran de veille, l'eau
se trouble au bout d'une minute aussi. Les poissons vont bien, c'est
juste qu'on ne les voit plus.

Vous avez le droit de le copier pour vos amis. Marquez mon nom dessus.`,
      en: `Fish Tank 1.1 - (c) 2005 Bastien

I made this myself. I am writing it here because someone already asked on
the forum, and I did not like the tone.

Without a license, the tank stays open for one minute. As a screen saver,
the water turns murky after one minute too. The fish are fine, you just
cannot see them any more.

You may copy it for your friends. Put my name on it.`,
    },
    readme: {
      fr: `AQUARIUM 1.1

Le bac se remplit tout seul : plus votre page perso reçoit de visites,
plus il y a de poissons. J'ai mis trois semaines à faire le lien entre
les deux, et je ne suis pas sûr de pouvoir le refaire.

- Un clic dans l'eau : une pincée de paillettes. Quand ils n'ont plus
  faim, elles tombent au fond.
- Laissez la souris dans l'eau sans bouger : les curieux viennent voir.
- Il y a un panneau « Ne pas taper à la vitre ». C'est le double-clic.
- Affichage, Utiliser comme écran de veille : il s'ajoute à la liste de
  Windows, dans Propriétés de Affichage.
- Le Minitel au fond est à ma tante. Il marche encore. Il donne le nombre
  de visites depuis le début.

Nouveau dans la 1.1 : les poissons ne sortent plus par la droite.

On m'a signalé une baleine. Je n'ai pas programmé de baleine.

Bastien`,
      en: `FISH TANK 1.1

The tank fills up by itself: the more visits your home page gets, the more
fish there are. It took me three weeks to connect the two, and I am not
sure I could do it again.

- Click in the water: a pinch of flakes. When they are no longer hungry,
  it sinks to the bottom.
- Leave the mouse in the water without moving: the curious ones come over.
- There is a sign saying "Do not tap on the glass". That is double-click.
- View, Use as Screen Saver: it joins the Windows list, in Display
  Properties.
- The Minitel at the bottom is my aunt's. It is what the French had before
  the Internet. It still works. It shows the number of visits so far.

New in 1.1: the fish no longer leave through the right side.

Someone reported a whale. I did not program a whale.

Bastien`,
    },
  },
};

export default aquarium;
