import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './searchCharacter.module.scss';

import type { SearchCharacterId } from '@/common/stores/searchStore';

/** Ce que fait le personnage : il attend, cherche, montre sa trouvaille ou s'occupe. */
type Mood = 'idle' | 'searching' | 'found' | 'jump' | 'tilt' | 'nap';

const PASTIMES: Mood[] = ['tilt', 'jump', 'tilt', 'nap'];
const PASTIME_MS: Partial<Record<Mood, number>> = { tilt: 2600, jump: 1300, nap: 7000, found: 2600 };
/** Le temps qu'il tient en place. */
const PATIENCE_MS = 9000;

const Paw: React.FC<{ x: number; y: number; width: number }> = ({ x, y, width }) => (
  <>
    <path d={`M${x} ${y + 9}q-3-8 4-9h${width - 8}q7 1 4 9-2 2-${width / 2} 2t-${width / 2}-2z`} fill="url(#dog-cream)" stroke="#8a5518" />
    <path d={`M${x + width * 0.34} ${y + 5}v5M${x + width * 0.66} ${y + 5}v5`} stroke="#8a5518" strokeLinecap="round" />
  </>
);

/** Le chien : assis, langue pendante ; il a l'oreille mobile et la queue bavarde. */
const Dog: React.FC = () => (
  <svg viewBox="0 0 130 120" aria-hidden="true">
    <defs>
      <radialGradient id="dog-fur" cx=".35" cy=".25" r=".85">
        <stop offset="0" stopColor="#ffe3a0" />
        <stop offset=".5" stopColor="#efb551" />
        <stop offset="1" stopColor="#bf7a22" />
      </radialGradient>
      <linearGradient id="dog-ear" x2=".7" y2="1">
        <stop offset="0" stopColor="#cf8a3a" />
        <stop offset="1" stopColor="#7a430f" />
      </linearGradient>
      <radialGradient id="dog-cream" cx=".4" cy=".25" r=".9">
        <stop offset="0" stopColor="#fffdf2" />
        <stop offset=".6" stopColor="#fbeac3" />
        <stop offset="1" stopColor="#e2bf82" />
      </radialGradient>
      <linearGradient id="dog-collar" x2="0" y2="1">
        <stop offset="0" stopColor="#ff7a5c" />
        <stop offset="1" stopColor="#b3170c" />
      </linearGradient>
    </defs>
    <ellipse cx="66" cy="112" rx="44" ry="5.500" fill="#0a1c5c" opacity=".28" />
    <g className={styles.whole}>
      <path className={styles.tail} d="M92 98c12 3 24-6 25-24 .4-7-6-8-7.500-1-1.800 9-9 13-19.500 13z" fill="url(#dog-fur)" stroke="#8a5518" strokeWidth="1.300" />
      <path d="M46 62c18-9 40 2 48 20 5 12 4 24-4 27H48c-7-13-8-33-2-47z" fill="url(#dog-fur)" stroke="#8a5518" strokeWidth="1.300" />
      <path d="M70 109c-6-13-1-29 13-29 12 0 17 13 12 29z" fill="url(#dog-fur)" stroke="#8a5518" strokeWidth="1.300" />
      <Paw x={71} y={101} width={29} />
      <path d="M44 64q12 7 22 0 3 18-4 34-8 6-16 0-6-16-2-34z" fill="url(#dog-cream)" />
      <path d="M57 74q9-2 10 3 2 13-1 28H55q-1-17 2-31z" fill="url(#dog-fur)" stroke="#8a5518" strokeWidth="1.300" />
      <Paw x={51} y={101} width={20} />
      <path d="M38 72q9-3 11 2 3 14 1 31H38q-3-18 0-33z" fill="url(#dog-fur)" stroke="#8a5518" strokeWidth="1.300" />
      <Paw x={33} y={101} width={20} />
      <path d="M34 62q14 10 33 0l3 5.500Q50 79 33 68.500z" fill="url(#dog-collar)" stroke="#6d0a03" />
      <circle cx="49" cy="76.500" r="5" fill="#ffd84a" stroke="#8a6a10" />
      <path d="M46.500 75q1-2 3-2" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" />
      <g className={styles.head}>
        <path className={styles.farEar} d="M26 16C14 16 7 28 8 42c.6 8 7 11 11 5 4-7 5-18 9-24z" fill="url(#dog-ear)" stroke="#6b3f0e" strokeWidth="1.300" />
        <path d="M44 6c16-2 27 8 28 22 1 9 0 18-4 25-5 9-14 13-24 13-13 0-22-7-24-19-2-10 0-18 3-26C27 12 34 7 44 6z" fill="url(#dog-fur)" stroke="#8a5518" strokeWidth="1.300" />
        <path d="M44 8q-4 12-3 26h7q1-15 2-26z" fill="#fff3cf" opacity=".75" />
        <path d="M41 6q1-5 6-5-2 2-1 4 3-3 7-2-3 1-3 4z" fill="#efb551" stroke="#8a5518" strokeLinejoin="round" />
        <path className={styles.ear} d="M66 13c13 0 20 12 20 27 0 12-7 18-12 11-6-8-6-23-12-31-1-4 1-7 4-7z" fill="url(#dog-ear)" stroke="#6b3f0e" strokeWidth="1.300" />
        <g className={styles.eyes}>
          <ellipse cx="32" cy="29" rx="5.200" ry="6.500" fill="#fff" stroke="#6b3f0e" />
          <ellipse cx="54" cy="29" rx="5.600" ry="6.800" fill="#fff" stroke="#6b3f0e" />
          <g className={styles.pupils}>
            <ellipse cx="32.500" cy="30.500" rx="3" ry="4" fill="#2a1606" />
            <ellipse cx="53" cy="30.500" rx="3.200" ry="4.200" fill="#2a1606" />
            <circle cx="31.500" cy="28.500" r="1.200" fill="#fff" />
            <circle cx="52" cy="28.500" r="1.300" fill="#fff" />
          </g>
        </g>
        <path className={styles.lids} d="M26 30q6 5 12 0M47.500 30q6.500 5 13 0" fill="none" stroke="#6b3f0e" strokeWidth="2" strokeLinecap="round" />
        <path d="M26 19q5-4 10-1M49 18q6-3 11 2" fill="none" stroke="#9a5f1c" strokeWidth="2.200" strokeLinecap="round" />
        <path className={styles.tongue} d="M36 55q6 2 11 0 2 12-4 13.500-7 .5-7-13.500z" fill="#f2788c" stroke="#a83248" />
        <path d="M41 33c9 0 20 5 20 14 0 8-8 11-14 9-2-.7-4-2-6-4-2 2-4 3.500-7 4-7 1-13-3-13-9 0-9 11-14 20-14z" fill="url(#dog-cream)" stroke="#b98a48" />
        <path d="M41 45v7M41 52q-5 6-12 4M41 52q6 6 13 3" fill="none" stroke="#6b3f0e" strokeWidth="1.700" strokeLinecap="round" />
        <path d="M33 38q0-5 8-5t8 5q-1 7-8 8-7-1-8-8z" fill="#231811" stroke="#000" strokeWidth=".6" />
        <ellipse cx="38" cy="36.300" rx="3" ry="1.500" fill="#fff" opacity=".85" />
        <path d="M27 47h.1M30.500 50h.1M52 50h.1M55.500 47h.1" stroke="#9a6a2c" strokeWidth="1.700" strokeLinecap="round" />
      </g>
    </g>
    <g className={styles.dust} fill="#fff" stroke="#8fa4d8">
      <circle cx="16" cy="104" r="4" />
      <circle cx="9" cy="98" r="2.600" />
      <circle cx="22" cy="97" r="2" />
    </g>
    <g className={styles.snore} fill="#fff" fontFamily="Tahoma, sans-serif" fontWeight="bold">
      <text x="86" y="30" fontSize="11">z</text>
      <text x="95" y="18" fontSize="15">Z</text>
    </g>
  </svg>
);

/** L'enchanteur : chapeau étoilé, longue barbe et baguette. */
const Wizard: React.FC = () => (
  <svg viewBox="0 0 130 120" aria-hidden="true">
    <defs>
      <linearGradient id="wizard-robe" x2="1" y2=".4">
        <stop offset="0" stopColor="#9a86f0" />
        <stop offset=".45" stopColor="#4c37c0" />
        <stop offset="1" stopColor="#1e1270" />
      </linearGradient>
      <linearGradient id="wizard-beard" x2=".6" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#bcc7de" />
      </linearGradient>
      <radialGradient id="wizard-skin" cx=".4" cy=".3" r=".8">
        <stop offset="0" stopColor="#ffe9d0" />
        <stop offset="1" stopColor="#e0a271" />
      </radialGradient>
    </defs>
    <ellipse cx="64" cy="112" rx="36" ry="5.500" fill="#0a1c5c" opacity=".28" />
    <g className={styles.whole}>
      <path d="M46 58q18-9 36 0c8 14 13 34 15 51q-33 7-66 0c2-18 6-37 15-51z" fill="url(#wizard-robe)" stroke="#140b52" strokeWidth="1.300" />
      <path d="M32 101q32 6 64 0l1 8q-33 7-66 0z" fill="#ffd84a" stroke="#8a6a10" />
      <path d="M46 62q-15 9-19 27l11 4q4-9 12-13z" fill="url(#wizard-robe)" stroke="#140b52" strokeWidth="1.300" />
      <circle cx="33" cy="93" r="5" fill="url(#wizard-skin)" stroke="#8a5a30" />
      <g className={styles.tail}>
        <path d="M80 62q15 3 23 17l-9 8q-7-7-15-8z" fill="url(#wizard-robe)" stroke="#140b52" strokeWidth="1.300" />
        <path d="M101 82l15-26" stroke="#4a2a08" strokeWidth="4" strokeLinecap="round" />
        <path d="M101 82l15-26" stroke="#c98a45" strokeWidth="2" strokeLinecap="round" />
        <circle cx="100" cy="83" r="5" fill="url(#wizard-skin)" stroke="#8a5a30" />
        <path d="M117 42l2.500 7.500 7.500 2.500-7.500 2.500L117 62l-2.500-7.500L107 52l7.500-2.500z" fill="#ffe65c" stroke="#b07a08" strokeLinejoin="round" />
      </g>
      <g className={styles.head}>
        <ellipse cx="64" cy="46" rx="18" ry="17" fill="url(#wizard-skin)" stroke="#8a5a30" strokeWidth="1.200" />
        <path d="M45 44c-1 24 6 42 19 50 13-8 20-26 19-50-4 8-9 9-12 8-4-2-10-2-14 0-3 1-8 0-12-8z" fill="url(#wizard-beard)" stroke="#7686a8" strokeWidth="1.200" />
        <path d="M55 64q3 10 7 20M66 62q2 10 0 20M74 60q-1 8-4 15" fill="none" stroke="#a3b1cd" strokeLinecap="round" />
        <g className={styles.eyes}>
          <ellipse cx="57" cy="42" rx="4" ry="4.600" fill="#fff" stroke="#8a5a30" />
          <ellipse cx="71" cy="42" rx="4" ry="4.600" fill="#fff" stroke="#8a5a30" />
          <g className={styles.pupils}>
            <circle cx="57.500" cy="43" r="2.300" fill="#1c3f9c" />
            <circle cx="70.500" cy="43" r="2.300" fill="#1c3f9c" />
          </g>
        </g>
        <path className={styles.lids} d="M53 43q4 3 8 0M67 43q4 3 8 0" fill="none" stroke="#8a5a30" strokeWidth="1.800" strokeLinecap="round" />
        <path d="M51 36q5-4 10-1M67 35q5-3 10 1" fill="none" stroke="#e8edf7" strokeWidth="3.400" strokeLinecap="round" />
        <path d="M64 42q5 7 0 9-5-1-3-5z" fill="url(#wizard-skin)" stroke="#8a5a30" />
        <path d="M51 56q7-5 13-1 6-4 13 1-6 4-13 1-7 3-13-1z" fill="#fff" stroke="#8c9bbb" />
        <path d="M41 34Q58 24 68 3q4 20 19 31-23 8-46 0z" fill="url(#wizard-robe)" stroke="#140b52" strokeWidth="1.300" strokeLinejoin="round" />
        <path d="M42 31q22 7 43 0l3 4q-24 9-48 0z" fill="#ffd84a" stroke="#8a6a10" />
        <path d="M64 13l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500zM74 23l.9 2.300 2.300.9-2.300.9-.9 2.300-.9-2.300-2.300-.9 2.300-.9z" fill="#ffe65c" />
      </g>
    </g>
    <g className={styles.dust} fill="#ffe65c" stroke="#b07a08" strokeWidth=".6">
      <path d="M112 30l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" />
      <path d="M98 40l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200z" />
      <path d="M122 72l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200z" />
    </g>
    <g className={styles.snore} fill="#fff" fontFamily="Tahoma, sans-serif" fontWeight="bold">
      <text x="88" y="30" fontSize="11">z</text>
      <text x="96" y="18" fontSize="15">Z</text>
    </g>
  </svg>
);

const CHARACTERS: Record<SearchCharacterId, React.FC> = { dog: Dog, wizard: Wizard };

interface SearchCharacterProps {
  character: SearchCharacterId;
  isSearching: boolean;
  /** La recherche vient d'aboutir : il s'en félicite. */
  hasFound: boolean;
}

/** Le personnage de l'Assistant Recherche. Un clic l'amuse. */
export const SearchCharacter: React.FC<SearchCharacterProps> = ({ character, isSearching, hasFound }) => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'search' });
  const [mood, setMood] = useState<Mood>('idle');
  const shown: Mood = isSearching ? 'searching' : mood;

  useEffect(() => setMood(hasFound ? 'found' : 'idle'), [hasFound, isSearching]);

  useEffect(() => {
    if (isSearching) return;
    const next = mood === 'idle' ? PASTIMES[Math.floor(Math.random() * PASTIMES.length)] : 'idle';
    const timer = window.setTimeout(() => setMood(next), PASTIME_MS[mood] ?? PATIENCE_MS * (0.7 + Math.random()));
    return () => window.clearTimeout(timer);
  }, [mood, isSearching]);

  const Character = CHARACTERS[character];
  return (
    <button type="button" className={`${styles.character} ${styles[shown]}`} aria-label={t(`character.${character}`)} onClick={() => setMood(mood === 'nap' ? 'tilt' : 'jump')}>
      <Character />
    </button>
  );
};
