import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './ads.module.scss';

import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { change, useHomePageStore } from '../../store';
import { gameText } from '../../texts';
import { Duck } from '../site/art';

/** La barre d'outils que la fausse alerte vient d'installer. */
export const SpyBar: React.FC<{ windowId: string; onNavigate: (url: string) => void }> = ({ windowId, onNavigate }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const isInstalled = useHomePageStore(({ game }) => game.effects.some(({ type, until }) => type === 'slow' && until > Date.now()));
  const [isAsking, setIsAsking] = useState(false);
  if (!isInstalled) return null;
  const search = () => onNavigate(`http://www.toile2000.pc/recherche?q=${encodeURIComponent(gameText('popup.duck.button'))}`);
  return (
    <div role="toolbar" aria-label={gameText('spyBar.name')} className={styles.spyBar}>
      <Duck size={22} />
      <b>{gameText('spyBar.name')}</b>
      <input type="text" readOnly placeholder={gameText('spyBar.search')} aria-label={gameText('spyBar.search')} />
      <button type="button" onClick={search}>{gameText('spyBar.go')}</button>
      <button type="button" onClick={search}>{gameText('spyBar.smileys')}</button>
      <button type="button" onClick={search}>{gameText('spyBar.weather')}</button>
      <button type="button" onClick={() => setIsAsking(true)}>{gameText('spyBar.remove')}</button>
      {isAsking && (
        <MessageBox
          windowId={windowId}
          title={gameText('spyBar.name')}
          icon="question"
          message={gameText('spyBar.ask')}
          confirmLabel={t('yes')}
          cancelLabel={t('no')}
          onCancel={() => setIsAsking(false)}
          onConfirm={() => {
            setIsAsking(false);
            change((game) => ({ ...game, effects: game.effects.filter(({ type }) => type !== 'slow') }));
          }}
        />
      )}
    </div>
  );
};
