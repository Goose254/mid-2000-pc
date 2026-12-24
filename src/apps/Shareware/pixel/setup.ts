import type { NativeSetup } from '../native';

const pixel: NativeSetup = {
  name: { fr: 'Pixel', en: 'Pixel' },
  publisher: 'Kévin_du_38 & Julien',
  description: { fr: 'Une chatte sur le Bureau', en: 'A cat on the desktop' },
  exe: 'pixel.exe',
  setup: {
    folder: 'Pixel',
    licence: {
      fr: `Pixel 1.3 - (c) 2005 Kévin_du_38 (la chatte) et Julien (le programme)

Vous pouvez essayer Pixel une minute, autant de fois que vous voulez.
Après, il lui faut sa licence, sinon elle rentre chez moi.

Pixel n'abîme rien : elle marche sur les fenêtres, pas dans vos dossiers.
Elle ne lit pas vos documents. Elle ne sait pas lire.

Elle reste ma chatte. La licence, c'est un droit de visite.`,
      en: `Pixel 1.3 - (c) 2005 Kevin_du_38 (the cat) and Julien (the program)

You can try Pixel for one minute, as many times as you like.
After that she needs her license, otherwise she goes back home to me.

Pixel breaks nothing: she walks on windows, not in your folders.
She does not read your documents. She cannot read.

She is still my cat. The license gives you visiting rights.`,
    },
    readme: {
      fr: `PIXEL 1.3

Trois ans, tricolore, 3,8 kg. Julien l'a programmée, moi je lui ai tenu
les pattes pour les photos.

- Elle marche sur les fenêtres et sur la barre des tâches, et saute de
  l'une à l'autre. Si vous fermez une fenêtre sous elle, elle tombe. Elle
  se lave juste après, comme si de rien n'était.
- Attrapez-la avec la souris pour la porter. Lâchez-la où vous voulez.
- Passez la souris sur elle sans cliquer, plusieurs fois : elle ronronne.
- Bougez la souris juste au-dessus de sa tête : elle essaie de l'avoir.
- Clic droit sur elle, ou sur son icône près de l'horloge : la pelote, les
  croquettes, et de quoi l'appeler. La pelote se lance aussi à la main.
- La nuit, elle dort plus. Le jour aussi.

Elle se cache derrière les fenêtres. Ce n'est pas un bug, attendez.

Nouveau dans la 1.3 : elle ne mange plus les raccourcis du Bureau.
Nouveau dans la 1.2 : on peut couper le son (merci Mamie).

Kévin`,
      en: `PIXEL 1.3

Three years old, calico, 3.8 kg. Julien programmed her, and I held her
paws for the photos.

- She walks on windows and on the taskbar, and jumps from one to another.
  If you close a window under her, she falls. She washes right afterward,
  as if nothing had happened.
- Grab her with the mouse to carry her. Drop her wherever you like.
- Move the mouse over her without clicking, several times: she purrs.
- Move the mouse just above her head: she tries to catch it.
- Right-click her, or her icon near the clock: the ball of yarn, the cat
  food, and a way to call her. You can also throw the ball by hand.
- At night she sleeps more. In the daytime too.

She hides behind windows. It is not a bug, just wait.

New in 1.3: she no longer eats the shortcuts on the desktop.
New in 1.2: you can turn the sound off (thanks, Grandma).

Kevin`,
    },
  },
};

export default pixel;
