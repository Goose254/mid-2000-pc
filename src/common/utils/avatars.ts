import Snowflake from '@/assets/account-pictures/snowflake.svg';
import Football from '@/assets/account-pictures/football.svg';
import Fish from '@/assets/account-pictures/fish.svg';
import Palms from '@/assets/account-pictures/palms.svg';
import Butterfly from '@/assets/account-pictures/butterfly.svg';
import Rocket from '@/assets/account-pictures/rocket.svg';
import Flower from '@/assets/account-pictures/flower.svg';
import Duck from '@/assets/account-pictures/duck.svg';
import DefaultAvatarImage from '@/assets/default-avatar.png';

/** Image de compte : les échecs livrés avec le projet, et huit dessins dans l'esprit de ceux de XP. */
export interface AvatarDefinition {
  /** Identifiant enregistré dans le compte ; les couleurs datent des premières versions. */
  id: string;
  src: string;
}

export const DEFAULT_AVATAR_ID = 'chess';

export const AVATARS: AvatarDefinition[] = [
  { id: 'chess', src: DefaultAvatarImage },
  { id: 'blue', src: Snowflake },
  { id: 'green', src: Football },
  { id: 'orange', src: Fish },
  { id: 'red', src: Palms },
  { id: 'teal', src: Butterfly },
  { id: 'purple', src: Rocket },
  { id: 'pink', src: Flower },
  { id: 'duck', src: Duck },
];

export const getAvatarById = (id: string | undefined): AvatarDefinition => AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
