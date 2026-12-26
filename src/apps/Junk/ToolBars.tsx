import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './junk.module.scss';

import { useFsStore } from '@/common/fs';
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { installedBars } from './bars';
import { BarId, CHERCHE_TOUT_URL } from './catalog';
import { iconUrl } from './packages';

const FACES = ['#ffd91f', '#ff9ac8', '#9be36a', '#8fd0ff', '#ffb04a', '#d7a2ff'];

const Smileys: React.FC = () => (
  <span className={styles.faces} aria-hidden="true">
    {FACES.map((color, index) => (
      <svg key={color} viewBox="0 0 20 20" width="18" height="18" style={{ animationDelay: `${index * -0.17}s` }}>
        <circle cx="10" cy="10" r="9" fill={color} stroke="#5b4300" />
        <circle cx="7" cy="8" r="1.500" />
        <circle cx="13" cy="8" r="1.500" />
        <path d="M5 12q5 5 10 0" fill="none" stroke="#5b4300" strokeWidth="1.500" />
      </svg>
    ))}
  </span>
);

/** Les barres d'outils que personne n'a demandées, empilées sous celles d'Internet Explorer. */
export const ToolBars: React.FC<{ onNavigate: (url: string) => void }> = ({ onNavigate }) => {
  const { t } = useTranslation('Junk', { keyPrefix: 'bar' });
  useInstalledProgramsStore((state) => state.settings.programs);
  useFsStore((state) => state.root);
  const [query, setQuery] = useState('');
  const go = (words = '') => onNavigate(words ? `${CHERCHE_TOUT_URL}?q=${encodeURIComponent(words)}` : CHERCHE_TOUT_URL);
  const bars = installedBars();
  if (bars.length === 0) return null;

  const contents: Record<BarId, React.ReactNode> = {
    cherche: (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          go(query);
        }}
      >
        <input type="text" value={query} aria-label={t('cherche.field')} placeholder={t('cherche.field')} onChange={({ target }) => setQuery(target.value)} />
        <button type="submit">{t('cherche.search')}</button>
        {(['ringtones', 'games', 'love'] as const).map((key) => (
          <button key={key} type="button" onClick={() => go(t(`cherche.${key}`))}>{t(`cherche.${key}`)}</button>
        ))}
      </form>
    ),
    smiley: (
      <>
        <Smileys />
        <button type="button" onClick={() => go(t('smiley.words'))}>{t('smiley.more')}</button>
      </>
    ),
    astro: (
      <button type="button" className={styles.marquee} onClick={() => go(t('astro.words'))}>
        <span>{t('astro.text')}</span>
      </button>
    ),
  };
  return (
    <div className={styles.bars}>
      {bars.map((bar) => (
        <div key={bar} role="toolbar" aria-label={t(`${bar}.name`)} data-bar={bar}>
          <img src={iconUrl(bar)} alt="" width={16} height={16} />
          {contents[bar]}
        </div>
      ))}
    </div>
  );
};
