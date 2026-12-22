import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './welcome.module.scss';

import { COMPUTER, CONTROL_PANEL, ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import XPLogo from '@/assets/xp-logon-logo.png';
import SpiderIcon from '@/assets/icons/spider.svg';
import MediaIcon from '@/assets/program-icons/setup_wm.exe_14_71-7.png';
import InternetIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32528-7.png';
import ComputerIcon from '@/assets/windows-icons/mycomputer-48.png';
import SecurityIcon from '@/assets/icons/security.svg';

interface Topic {
  id: 'basics' | 'media' | 'internet' | 'safety' | 'games';
  color: string;
  icon: string;
  appId: string;
  args?: unknown;
}

const TOPICS: Topic[] = [
  { id: 'basics', color: '#e8762c', icon: ComputerIcon, appId: 'explorer.exe', args: { location: COMPUTER } satisfies ExplorerLaunchArgs },
  { id: 'media', color: '#4d9a2a', icon: MediaIcon, appId: 'wmplayer.exe' },
  { id: 'internet', color: '#2f6fd6', icon: InternetIcon, appId: 'iexplore.exe' },
  { id: 'safety', color: '#c9382c', icon: SecurityIcon, appId: 'explorer.exe', args: { location: CONTROL_PANEL } satisfies ExplorerLaunchArgs },
  { id: 'games', color: '#8a4fc0', icon: SpiderIcon, appId: 'spider.exe' },
];
const POINTS = ['one', 'two', 'three', 'four'];

/** « Visite guidée de Windows XP » : un accueil, puis cinq sujets. */
export const TourWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Welcome', { keyPrefix: 'tour' });
  /** -1 : l'accueil. */
  const [index, setIndex] = useState(-1);
  const mainRef = useRef<HTMLButtonElement>(null);
  const topic = TOPICS[index] as Topic | undefined;
  const isLast = index === TOPICS.length - 1;
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => mainRef.current?.focus({ preventScroll: true }), [index]);

  return (
    <div className={styles.tour} style={{ '--topic': topic?.color ?? '#5a7edc' } as React.CSSProperties} onKeyDown={({ key }) => key === 'Escape' && close()}>
      <nav className={styles.tourTopics} aria-label={t('topics')}>
        {TOPICS.map(({ id, color }, position) => (
          <button key={id} type="button" aria-current={position === index || undefined} style={{ '--tab': color } as React.CSSProperties} onClick={() => setIndex(position)}>
            {t(`${id}.tab`)}
          </button>
        ))}
      </nav>
      {topic ? (
        <div key={topic.id} className={styles.tourPage}>
          <div className={styles.tourPicture}>
            <img src={topic.icon} alt="" />
          </div>
          <div>
            <h2>{t(`${topic.id}.title`)}</h2>
            <ul>
              {POINTS.map((point) => (
                <li key={point}>{t(`${topic.id}.${point}`)}</li>
              ))}
            </ul>
            <button type="button" className={styles.tourTry} onClick={() => useAppsStore.getState().launchApp(topic.appId, topic.args)}>
              {t(`${topic.id}.try`)}
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.tourCover}>
          <img src={XPLogo} alt="Windows XP" />
          <h2>{t('title')}</h2>
          <p>{t('intro')}</p>
        </div>
      )}
      <div className={styles.tourFooter}>
        <button type="button" onClick={close}>
          {t('exit')}
        </button>
        <span>{topic && t('position', { index: index + 1, count: TOPICS.length })}</span>
        <button type="button" disabled={!topic} onClick={() => setIndex(index - 1)}>
          ◄ {t('back')}
        </button>
        <button ref={mainRef} type="button" onClick={() => (isLast ? close() : setIndex(index + 1))}>
          {t(isLast ? 'finish' : topic ? 'next' : 'start')} ►
        </button>
      </div>
    </div>
  );
};
