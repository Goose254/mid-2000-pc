import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './ads.module.scss';

import ZoneIcon from '@/assets/icons/zone-internet.png';
import HtmlIcon from '@/assets/icons/html-file.svg';
import WarningIcon from '@/assets/icons/message-warning.svg';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { chainVisits, POPUP_LIFE, PopupKind } from '../../engine/popups';
import { pageTitle } from '../../page';
import { useHomePageStore } from '../../store';
import { gameText, quantity } from '../../texts';
import { Duck, Star } from '../site/art';

interface BodyProps {
  kind: PopupKind;
  /** Maillon de la chaîne, ou rang dans la tempête. */
  link: number;
  /** Un clic sur ce qui rapporte, ou qui le prétend. */
  onTake: () => void;
}

const Million: React.FC<BodyProps> = ({ kind, onTake }) => (
  <div className={styles.million}>
    <h1>{gameText(`popup.${kind}.head`)}</h1>
    <p>{gameText(`popup.${kind}.text`)}</p>
    <button type="button" onClick={onTake}>{gameText(`popup.${kind}.button`)}</button>
  </div>
);

const FrontPage: React.FC<BodyProps> = ({ kind, onTake }) => (
  <div className={styles.frontpage}>
    <header>{gameText('workshop.host')}<i>2000</i></header>
    <figure aria-hidden="true">
      <Star size={20} />
      <b>{pageTitle(useHomePageStore.getState().game)}</b>
      <Star size={20} />
      <hr />
    </figure>
    <div>
      <h1>{gameText(`popup.${kind}.head`)}</h1>
      <p>{gameText(`popup.${kind}.text`)}</p>
      <button type="button" onClick={onTake}>{gameText(`popup.${kind}.button`)}</button>
    </div>
  </div>
);

/** Ceux qui écrivent tous en même temps. */
const WRITERS = ['xX_d4rk_Xx', 'ptite_puce_13', 'julien', 'tuning-206'];

const Buzz: React.FC<BodyProps> = ({ kind, onTake }) => (
  <div className={styles.buzz}>
    <h1>{gameText(`popup.${kind}.head`)}</h1>
    <ul aria-hidden="true">
      {[...WRITERS, gameText('popup.buzz.guest')].map((name, index) => (
        <li key={name} style={{ animationDelay: `${index * 0.35}s` }}>{name} <i>…</i></li>
      ))}
    </ul>
    <p>{gameText(`popup.${kind}.text`)}</p>
    <button type="button" onClick={onTake}>{gameText(`popup.${kind}.button`)}</button>
  </div>
);

const DuckHunt: React.FC<BodyProps> = ({ kind, onTake }) => (
  <div className={styles.duck}>
    <h1>{gameText(`popup.${kind}.head`)}</h1>
    <button type="button" aria-label={gameText(`popup.${kind}.button`)} onClick={onTake}>
      <Duck size={66} />
    </button>
    <p>{gameText(`popup.${kind}.text`)}</p>
  </div>
);

const Chain: React.FC<BodyProps> = ({ kind, link, onTake }) => {
  const visits = quantity(chainVisits(useHomePageStore.getState().rates, link));
  return (
    <div className={styles.chain} style={{ '--turn': `${link * 67}deg` } as React.CSSProperties}>
      <h1>{gameText(`popup.${kind}.head`)}</h1>
      <p>{gameText(`popup.${kind}.text`, { visits })}</p>
      <button type="button" onClick={onTake}>{gameText(`popup.${kind}.button`)}</button>
    </div>
  );
};

const Storm: React.FC<BodyProps> = ({ kind, link, onTake }) => (
  <div className={styles.storm} style={{ '--turn': `${link * 47}deg` } as React.CSSProperties}>
    <h1>{gameText(`popup.${kind}.head`)}</h1>
    <p>{gameText(`popup.${kind}.offer.${link + 1}`)}</p>
    <button type="button" onClick={onTake}>{gameText(`popup.${kind}.button`)}</button>
  </div>
);

/** Une page qui imite une boîte de Windows, croix comprise : seule celle de la vraie fenêtre la referme. */
const FakeAlert: React.FC<BodyProps> = ({ kind, onTake }) => (
  <div className={styles.alert}>
    <div>
      <header>
        <b>{gameText(`popup.${kind}.title`)}</b>
        <button type="button" aria-label={gameText(`popup.${kind}.cross`)} onClick={onTake}>×</button>
      </header>
      <p>
        <img src={WarningIcon} alt="" />
        <span><b>{gameText(`popup.${kind}.head`)}</b>{gameText(`popup.${kind}.text`)}</span>
      </p>
      <button type="button" onClick={onTake}>{gameText(`popup.${kind}.button`)}</button>
    </div>
  </div>
);

const BODIES: Record<PopupKind, React.FC<BodyProps>> = {
  million: Million, frontpage: FrontPage, buzz: Buzz, duck: DuckHunt, chain: Chain, storm: Storm, alert: FakeAlert,
};

/** Publicité, dans sa fenêtre sans barre d'outils. Le Service Pack 2 lui impose une barre d'état. */
export const Ad: React.FC<BodyProps & { windowId: string }> = ({ windowId, ...body }) => {
  const { t } = useTranslation('InternetExplorer');
  const Body = BODIES[body.kind];

  // Personne ne répond : elle s'en va.
  useEffect(() => {
    const timer = window.setTimeout(() => useWindowsStore.getState().closeWindow(windowId), POPUP_LIFE * 1000);
    return () => window.clearTimeout(timer);
  }, [windowId]);

  return (
    <div className={styles.window}>
      <Body {...body} />
      <WindowStatusBar>
        <StatusBarItem>
          <img src={HtmlIcon} alt="" />
          <span>{t('status.done')}</span>
        </StatusBarItem>
        <StatusBarItem className={styles.zone}>
          <img src={ZoneIcon} alt="" />
          <span>Internet</span>
        </StatusBarItem>
      </WindowStatusBar>
    </div>
  );
};
