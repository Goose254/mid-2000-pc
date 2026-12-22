import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './searchCharacter.module.scss';

import type { SearchCharacterId } from '@/common/stores/searchStore';
import courtney from '@/assets/characters/courtney.json';
import CourtneySheet from '@/assets/characters/courtney.png';
import dog from '@/assets/characters/dog.json';
import DogSheet from '@/assets/characters/dog.png';
import earl from '@/assets/characters/earl.json';
import EarlSheet from '@/assets/characters/earl.png';
import wizard from '@/assets/characters/wizard.json';
import WizardSheet from '@/assets/characters/wizard.png';

/** Une animation : image de la planche, durée en centièmes de seconde, image, durée… */
type Frames = number[];

interface Character {
  width: number;
  height: number;
  columns: number;
  rest: Frames;
  show: Frames;
  searching: Frames;
  found: Frames;
  click: Frames;
  pastimes: Frames[];
}

const CHARACTERS: Record<SearchCharacterId, { sheet: string; data: Character }> = {
  dog: { sheet: DogSheet, data: dog },
  wizard: { sheet: WizardSheet, data: wizard },
  courtney: { sheet: CourtneySheet, data: courtney },
  earl: { sheet: EarlSheet, data: earl },
};

/** Le temps qu'il tient en place entre deux passe-temps. */
const PATIENCE_MS = 6000;

const prefersStillness = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

interface SearchCharacterProps {
  character: SearchCharacterId;
  isSearching: boolean;
  /** La recherche vient d'aboutir : il s'en félicite. */
  hasFound: boolean;
}

/** Le personnage de l'Assistant Recherche, animé par Microsoft Agent. Un clic l'amuse. */
export const SearchCharacter: React.FC<SearchCharacterProps> = ({ character, isSearching, hasFound }) => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'search' });
  const { sheet, data } = CHARACTERS[character];
  const [act, setAct] = useState<Frames>(data.show);
  const [frame, setFrame] = useState(act[0]);

  useEffect(() => setAct(data.show), [data]);

  useEffect(() => {
    if (isSearching) setAct(data.searching);
    else setAct((current) => (hasFound ? data.found : current === data.searching ? data.rest : current));
  }, [data, isSearching, hasFound]);

  useEffect(() => {
    if (prefersStillness()) return setFrame(data.rest[0]);
    let timer = 0;
    const play = (position: number) => {
      if (position < act.length) {
        setFrame(act[position]);
        timer = window.setTimeout(() => play(position + 2), act[position + 1] * 10);
      } else if (act === data.searching) play(0);
      else if (act !== data.rest) setAct(data.rest);
      else {
        const next = data.pastimes[Math.floor(Math.random() * data.pastimes.length)];
        timer = window.setTimeout(() => setAct(next), PATIENCE_MS * (0.5 + Math.random()));
      }
    };
    play(0);
    return () => window.clearTimeout(timer);
  }, [act, data]);

  const { width, height, columns } = data;
  return (
    <button
      type="button"
      className={styles.character}
      aria-label={t(`character.${character}`)}
      style={{
        width,
        height,
        backgroundImage: `url("${sheet}")`,
        backgroundPosition: `${-(frame % columns) * width}px ${-Math.floor(frame / columns) * height}px`,
      }}
      onClick={() => !isSearching && setAct(data.click)}
    />
  );
};
