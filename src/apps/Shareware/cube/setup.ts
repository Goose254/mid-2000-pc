import type { NativeSetup } from '../native';

const cube: NativeSetup = {
  name: { fr: 'Cube', en: 'Cube' },
  publisher: 'root66',
  description: { fr: 'Quatre bureaux dans un carton', en: 'Four desktops in a box' },
  exe: 'cube.exe',
  setup: {
    folder: 'Cube',
    licence: {
      fr: `Cube 1.0 - root66, 2005. Aucun droit réservé, sauf celui d'avoir raison.

Vous pouvez essayer Cube une minute, autant de fois que vous voulez.

Cube ne modifie pas Windows. J'aurais bien aimé, mais non. Quand vous le
quittez, les quatre bureaux n'en font plus qu'un, et toutes vos fenêtres
sont dessus. Rangez.

J'ai demandé que ce soit gratuit. Essayez-Moi a répondu que Pixel coûtait
déjà quelque chose et que ce ne serait pas juste pour elle.`,
      en: `Cube 1.0 - root66, 2005. No rights reserved, except the right to be right.

You can try Cube for one minute, as many times as you like.

Cube does not modify Windows. I would have liked to, but no. When you
quit, the four desktops become one again, with all your windows on it.
Tidy up.

I asked for it to be free. Essayez-Moi said that Pixel already costs
something, and that it would not be fair to her.`,
    },
    readme: {
      fr: `CUBE 1.0

Ça existe sous Linux depuis 2002. J'ai attendu trois ans que Windows le
fasse, puis j'ai eu un week-end.

- Ctrl+Alt+gauche ou droite : le bureau d'à côté. La molette, sur le fond
  du Bureau, marche aussi.
- Avec Maj en plus, la fenêtre active vient avec vous.
- Poussez une fenêtre contre le bord de l'écran et insistez : elle passe
  sur l'autre face.
- Ctrl+Alt+bas : le carton en entier. On le tourne à la souris, on
  s'approche à la molette, on entre dans un bureau d'un clic.
- Chaque bureau a son papier peint. Changez-le comme d'habitude, une fois
  dessus.

C'est un carton parce que je venais de déménager. Il y a une étiquette
dessous. Personne ne regarde jamais dessous.

J'ai laissé un terminal ouvert sur le bureau 4. Vous pouvez taper.

root66`,
      en: `CUBE 1.0

Linux has had this since 2002. I waited three years for Windows to do it,
then I had a weekend.

- Ctrl+Alt+left or right: the desktop next door. The mouse wheel, over the
  desktop background, works too.
- With Shift as well, the active window comes along.
- Push a window against the edge of the screen and insist: it goes over to
  the other side.
- Ctrl+Alt+down: the whole box. Turn it with the mouse, get closer with
  the wheel, click a desktop to go in.
- Each desktop has its own wallpaper. Change it the usual way, once you
  are on it.

It is a box because I had just moved. There is a label underneath. Nobody
ever looks underneath.

I left a terminal open on desktop 4. You can type.

root66`,
    },
  },
};

export default cube;
