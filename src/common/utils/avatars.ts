import Chess from '@/assets/account-pictures/chess.png';
import Airplane from '@/assets/account-pictures/airplane.png';
import Astronaut from '@/assets/account-pictures/astronaut.png';
import Ball from '@/assets/account-pictures/ball.png';
import Beach from '@/assets/account-pictures/beach.png';
import Butterfly from '@/assets/account-pictures/butterfly.png';
import Car from '@/assets/account-pictures/car.png';
import Cat from '@/assets/account-pictures/cat.png';
import DirtBike from '@/assets/account-pictures/dirt-bike.png';
import Dog from '@/assets/account-pictures/dog.png';
import Drip from '@/assets/account-pictures/drip.png';
import Duck from '@/assets/account-pictures/duck.png';
import Fish from '@/assets/account-pictures/fish.png';
import Frog from '@/assets/account-pictures/frog.png';
import Guitar from '@/assets/account-pictures/guitar.png';
import Horses from '@/assets/account-pictures/horses.png';
import Kick from '@/assets/account-pictures/kick.png';
import LiftOff from '@/assets/account-pictures/lift-off.png';
import PalmTree from '@/assets/account-pictures/palm-tree.png';
import PinkFlower from '@/assets/account-pictures/pink-flower.png';
import RedFlower from '@/assets/account-pictures/red-flower.png';
import Skater from '@/assets/account-pictures/skater.png';
import Snowflake from '@/assets/account-pictures/snowflake.png';

/** Images de compte de Windows XP. */
export interface AvatarDefinition {
  /** Identifiant enregistré dans le compte ; les couleurs datent des premières versions. */
  id: string;
  src: string;
}

export const DEFAULT_AVATAR_ID = 'chess';

export const AVATARS: AvatarDefinition[] = [
  { id: 'chess', src: Chess },
  { id: 'airplane', src: Airplane },
  { id: 'astronaut', src: Astronaut },
  { id: 'green', src: Ball },
  { id: 'beach', src: Beach },
  { id: 'teal', src: Butterfly },
  { id: 'car', src: Car },
  { id: 'cat', src: Cat },
  { id: 'dirt-bike', src: DirtBike },
  { id: 'dog', src: Dog },
  { id: 'drip', src: Drip },
  { id: 'duck', src: Duck },
  { id: 'orange', src: Fish },
  { id: 'frog', src: Frog },
  { id: 'guitar', src: Guitar },
  { id: 'horses', src: Horses },
  { id: 'kick', src: Kick },
  { id: 'purple', src: LiftOff },
  { id: 'red', src: PalmTree },
  { id: 'pink', src: PinkFlower },
  { id: 'red-flower', src: RedFlower },
  { id: 'skater', src: Skater },
  { id: 'blue', src: Snowflake },
];

export const getAvatarById = (id: string | undefined): AvatarDefinition => AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
