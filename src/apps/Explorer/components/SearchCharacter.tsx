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

/** Le chien : assis de trois quarts, gros yeux ronds et longues oreilles. */
const Dog: React.FC = () => (
  <svg viewBox="0 0 122 140" aria-hidden="true">
    <defs>
      <radialGradient id="dog-fur" cx=".42" cy=".3" r=".8">
        <stop offset="0" stopColor="#ffe11a" />
        <stop offset=".45" stopColor="#ffb80a" />
        <stop offset="1" stopColor="#b56a00" />
      </radialGradient>
      <linearGradient id="dog-leg" x2="1" y2=".2">
        <stop offset="0" stopColor="#e08a00" />
        <stop offset=".5" stopColor="#ffd21a" />
        <stop offset="1" stopColor="#c67a00" />
      </linearGradient>
      <linearGradient id="dog-ear" x1="1" y1="0" x2=".2" y2="1">
        <stop offset="0" stopColor="#a86400" />
        <stop offset="1" stopColor="#f0a000" />
      </linearGradient>
      <linearGradient id="dog-near-ear" x2=".9" y2="1">
        <stop offset="0" stopColor="#e79600" />
        <stop offset="1" stopColor="#ffe01a" />
      </linearGradient>
      <radialGradient id="dog-muzzle" cx=".45" cy=".3" r=".75">
        <stop offset="0" stopColor="#ffe75a" />
        <stop offset=".6" stopColor="#ecc02c" />
        <stop offset="1" stopColor="#a8800c" />
      </radialGradient>
      <radialGradient id="dog-eye" cx=".4" cy=".35" r=".7">
        <stop offset=".6" stopColor="#fff" />
        <stop offset="1" stopColor="#cfc6b4" />
      </radialGradient>
    </defs>
    <g className={styles.whole} strokeLinejoin="round">
      <path className={styles.tail} d="M92 110c8 1 14 4 25 2.500-8 3.500-18 4-26 1z" fill="#e79a00" stroke="#8f5600" strokeWidth=".8" />
      <path d="M37 60c10-8 26-8 34 0 7 8 11 20 17 30 7 11 8 21 3 27-16 8-38 6-50 0-7-16-6-40-4-57z" fill="url(#dog-fur)" />
      <path d="M36 74c-2 16 0 28 12 42l8-20z" fill="#8f5200" opacity=".55" />
      <path d="M36 88c1 8-4 18-9 28-8 1-17 4-18 9 1 5 8 7 18 5l12-8c5-10 6-22 5-32z" fill="url(#dog-leg)" />
      <path d="M14 129v-4M20 130v-4" stroke="#8a5200" strokeLinecap="round" />
      <path d="M40 119c6-6 7-14 7-24l6 8-6 22-14 5z" fill="#2c1700" opacity=".75" />
      <path d="M66 112c0-14 8-22 18-20 8 3 9 18 5 26l-22 3z" fill="url(#dog-leg)" />
      <path d="M62 126c1-7 7-9 14-8 8 0 13 2 12 8-1 6-6 7-13 6-8 0-13-1-13-6z" fill="url(#dog-leg)" />
      <path d="M68 131v-4M74 132v-5M80 132v-4" stroke="#8a5200" strokeLinecap="round" />
      <path d="M49 72c10-4 17 4 14 20-1 10-4 18-3 28l-12 2c1-9 3-18 1-29-2-8-3-15 0-21z" fill="url(#dog-leg)" />
      <path d="M32 129c0-7 7-10 15-10s14 2 14 7-5 9-14 10c-9 0-15-2-15-7z" fill="url(#dog-leg)" />
      <path d="M38 135v-4M44 136v-5M50 136v-4" stroke="#8a5200" strokeLinecap="round" />
      <path d="M63 66c8 8 13 18 14 28" fill="none" stroke="#ffe85a" strokeWidth="5" strokeLinecap="round" opacity=".5" />
      <path d="M36 52l30-6 .5 7c-6 5-19 8-30.500 6z" fill="#f00c0c" stroke="#8c0000" strokeWidth=".8" />
      <path d="M37 53.500l28-5" stroke="#ff8a7a" strokeWidth="1.400" opacity=".7" />
      <path d="M34.500 61l5-1 2 7-5 3-3-3z" fill="#fff7dc" stroke="#a8935a" strokeWidth=".8" />
      <g className={styles.head}>
        <path className={styles.farEar} d="M25 6C14 9 5 21 .5 36c-1 6 3 9 7 6C14 34 17 24 23 16z" fill="url(#dog-ear)" />
        <path d="M44 0c14 0 22 7 25 18 2 11 0 20-6 27-6 6-12 8-20 8-10 0-17-5-19-15-3-8-3-17-1-25C26 5 34 0 44 0z" fill="url(#dog-fur)" />
        <path d="M26 5C36-2 54-1 63 8 52 4 38 3 26 9z" fill="#7a4a00" opacity=".45" />
        <path className={styles.ear} d="M64 7c11-3 18 3 22 14 4 10 5 18 1 25-4 5-10 4-11-2-1-12-4-22-10-31z" fill="url(#dog-near-ear)" />
        <g className={styles.eyes}>
          <ellipse cx="33" cy="17" rx="7.600" ry="9" fill="url(#dog-eye)" stroke="#8f7440" strokeWidth=".6" />
          <ellipse cx="49.500" cy="18.500" rx="7.800" ry="9" fill="url(#dog-eye)" stroke="#8f7440" strokeWidth=".6" />
          <g className={styles.pupils}>
            <ellipse cx="33" cy="17" rx="4.500" ry="6" />
            <ellipse cx="49.500" cy="18.500" rx="4.500" ry="6" />
            <circle cx="31.500" cy="14" r="1.300" fill="#fff" />
            <circle cx="48" cy="15.500" r="1.300" fill="#fff" />
          </g>
        </g>
        <path className={styles.lids} d="M26 18q7 6 14 0M42 19.500q7 6 14.500 0" fill="none" stroke="#6b3f0e" strokeWidth="2.400" strokeLinecap="round" />
        <path className={styles.tongue} d="M33 43q6 2 11 0 1 9-5 10-6 0-6-10z" fill="#f2788c" stroke="#a83248" strokeWidth=".8" />
        <path d="M37 30c9 0 17 3 17 9-1 6-8 10-17 10-8-1-12-4-12-9s4-10 12-10z" fill="url(#dog-muzzle)" />
        <path d="M26 39c7 4 18 4 27-1" fill="none" stroke="#7a4a1c" strokeWidth="1.300" strokeLinecap="round" />
        <path d="M34 41.500q5 1.500 10 0" stroke="#d98a8a" strokeWidth="1.300" fill="none" />
        <path d="M27 28c0-4 5-5 10-5s9 2 9 6-5 7-10 7-9-3-9-8z" />
        <ellipse cx="33" cy="26.500" rx="3.500" ry="1.400" fill="#fff" opacity=".55" />
      </g>
    </g>
    <g className={styles.dust} fill="#fff" stroke="#8fa4d8">
      <circle cx="8" cy="112" r="4" />
      <circle cx="0" cy="106" r="2.600" />
      <circle cx="14" cy="104" r="2" />
    </g>
    <g className={styles.snore} fill="#fff" fontFamily="Tahoma, sans-serif" fontWeight="bold">
      <text x="90" y="12" fontSize="14">z</text>
      <text x="102" y="-2" fontSize="19">Z</text>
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
    <button type="button" data-character={character} className={`${styles.character} ${styles[shown]}`} aria-label={t(`character.${character}`)} onClick={() => setMood(mood === 'nap' ? 'tilt' : 'jump')}>
      <Character />
    </button>
  );
};
