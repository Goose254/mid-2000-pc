import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './junk.module.scss';

import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { InternetExplorerLaunchArgs } from '@/apps/InternetExplorer/main';
import type { AdId } from './ads';
import { CHERCHE_TOUT_URL } from './catalog';

const Fridge: React.FC = () => (
  <svg viewBox="0 0 90 150" width="90" height="150" aria-hidden="true">
    <rect x="4" y="4" width="82" height="138" rx="8" fill="#eef2f5" stroke="#7f8b95" strokeWidth="3" />
    <path d="M45 4v138M52 44v34M38 44v34" stroke="#7f8b95" strokeWidth="3" fill="none" />
    <rect x="12" y="40" width="20" height="28" rx="3" fill="#2a3137" />
    <path d="M14 142v6M76 142v6" stroke="#444" strokeWidth="6" />
    <path d="M66 4 90 28M54 4l36 36" stroke="#e01c1c" strokeWidth="8" />
  </svg>
);

const Cow: React.FC = () => (
  <svg viewBox="0 0 160 190" width="136" height="162" aria-hidden="true">
    <rect x="30" y="4" width="100" height="182" rx="18" fill="#34507e" />
    <path d="M112 4V-8" stroke="#34507e" strokeWidth="8" />
    <rect x="40" y="22" width="80" height="84" fill="#c9e4a8" />
    <path d="M52 52q-14-4-10-14 10-2 16 8M108 52q14-4 10-14-10-2-16 8" fill="#7d5a44" />
    <path d="M54 42q26-14 52 0l-6 44q-20 14-40 0z" fill="#fff" />
    <path d="M54 42q12-8 20-7 2 18-14 24zM106 42q-9-6-16-7 0 12 12 16z" fill="#333" />
    <ellipse cx="80" cy="84" rx="25" ry="15" fill="#f2a9ad" />
    <circle cx="71" cy="83" r="3.500" fill="#7b3f43" />
    <circle cx="89" cy="83" r="3.500" fill="#7b3f43" />
    <circle cx="68" cy="60" r="4" />
    <circle cx="93" cy="60" r="4" />
    <g fill="#e9eef5">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((key) => <rect key={key} x={44 + (key % 3) * 26} y={116 + Math.floor(key / 3) * 20} width="20" height="13" rx="5" />)}</g>
  </svg>
);

const Irma: React.FC = () => (
  <svg viewBox="0 0 140 120" width="150" height="128" aria-hidden="true">
    <path d="M22 52Q20 6 70 6t48 46q8 30-8 44H30Q14 82 22 52z" fill="#c2185b" />
    <ellipse cx="70" cy="52" rx="27" ry="31" fill="#f0c29b" />
    <path d="M42 40q28-24 56 0l2-12Q70 4 40 28z" fill="#7b1fa2" />
    <path d="M54 50q6-7 12 0-6 7-12 0zM74 50q6-7 12 0-6 7-12 0z" fill="#fff" stroke="#111" strokeWidth="2" />
    <circle cx="60" cy="50" r="2.500" />
    <circle cx="80" cy="50" r="2.500" />
    <path d="M58 68q12 9 24 0" stroke="#b3123c" strokeWidth="4" fill="none" />
    <circle cx="42" cy="64" r="6" fill="none" stroke="#ffd54a" strokeWidth="3" />
    <circle cx="98" cy="64" r="6" fill="none" stroke="#ffd54a" strokeWidth="3" />
    <circle cx="70" cy="101" r="19" fill="#b3e5fc" stroke="#fff" strokeWidth="2" />
    <path d="M60 97q3-8 11-8" stroke="#fff" strokeWidth="3" fill="none" />
  </svg>
);

const PICTURES: Partial<Record<AdId, React.FC>> = { frigo: Fridge, meuh: Cow, irma: Irma };

/** Une publicité ; où que l'on clique, on arrive au même endroit. */
export const Ad: React.FC<{ windowId: string; kind: AdId }> = ({ windowId, kind }) => {
  const { t } = useTranslation('Junk', { keyPrefix: `ad.${kind}` });
  const Picture = PICTURES[kind];
  return (
    <div className={`${styles.ad} ${styles[kind]}`}>
      <h1>{t('head')}</h1>
      {Picture && <Picture />}
      <p>{t('text')}</p>
      <button
        type="button"
        onClick={() => {
          useWindowsStore.getState().closeWindow(windowId);
          useAppsStore.getState().launchApp('iexplore.exe', { url: CHERCHE_TOUT_URL } satisfies InternetExplorerLaunchArgs);
        }}
      >
        {t('button')}
      </button>
      <small>{t('small')}</small>
    </div>
  );
};
