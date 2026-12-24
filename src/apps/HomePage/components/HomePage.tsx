import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './workshop/workshop.module.scss';

import { ScriptPrompt } from '@/apps/InternetExplorer/components/ScriptPrompt';
import type { LivePageProps } from '@/apps/InternetExplorer/liveSite';
import { playSound } from '@/common/sound/playSound';
import { tried } from '@/common/tips/triedStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { stopMusic } from '../music';
import { pageTitle, windowTitle } from '../page';
import { change, closePage, eraseGame, openPage, refreshPage, reward, takeDue, useHomePageStore } from '../store';
import { gameText } from '../texts';
import { openAds } from './ads/openAds';
import { SpyBar } from './ads/SpyBar';
import { Potato } from './site/art';
import { SiteView } from './SiteView';
import { RebuildDialog } from './workshop/RebuildDialog';
import { Workshop } from './workshop/Workshop';

/** L'atelier à gauche, la page à droite, comme deux cadres. */
export const HomePage: React.FC<LivePageProps> = ({ windowId, url, zoom, onNavigate, onHover, onMenu, onTitle, onPopup }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const [dialog, setDialog] = useState<'rename' | 'rebuild' | 'erase' | null>(null);
  const title = useHomePageStore(({ game }) => windowTitle(game));
  const hasIcon = useHomePageStore(({ game }) => game.upgrades.includes('favicon'));
  const close = () => setDialog(null);

  useEffect(() => onTitle(title, hasIcon ? <Potato /> : undefined), [title, hasIcon, onTitle]);
  useEffect(() => {
    openPage(windowId);
    return () => {
      closePage(windowId);
      if (useHomePageStore.getState().views.length === 0) stopMusic();
    };
  }, [windowId]);

  // La première fenêtre qui montre la page s'occupe de ses publicités.
  const due = useHomePageStore((state) => (state.views[0] === windowId ? state.due : null));
  useEffect(() => {
    if (!due) return;
    takeDue();
    onPopup(() => openAds(windowId.replace(/_main$/, ''), due));
  }, [due, onPopup, windowId]);

  const rename = (text: string) => {
    change((game) => ({ ...game, title: text.trim() || null }));
    if (!text.trim()) return;
    reward('title');
    tried('page-perso-titre');
  };
  return (
    <div className={styles.frames}>
      <SpyBar windowId={windowId} onNavigate={onNavigate} />
      <div className={styles.set}>
        <Workshop
          onRefresh={() => {
            refreshPage();
            playSound('navigate');
          }}
          onNavigate={onNavigate}
          onRename={() => setDialog('rename')}
          onRebuild={() => setDialog('rebuild')}
          onErase={() => setDialog('erase')}
        />
        <SiteView url={url} zoom={zoom} onNavigate={onNavigate} onHover={onHover} onMenu={onMenu} />
      </div>
      {dialog === 'rename' && (
        <ScriptPrompt windowId={windowId} message={gameText('workshop.renamePrompt')} value={pageTitle(useHomePageStore.getState().game)} onSubmit={rename} onClose={close} />
      )}
      {dialog === 'rebuild' && <RebuildDialog windowId={windowId} onClose={close} />}
      {dialog === 'erase' && (
        <MessageBox
          windowId={windowId}
          title="Microsoft Internet Explorer"
          icon="warning"
          message={gameText('honours.eraseText')}
          confirmLabel={t('ok')}
          cancelLabel={t('cancel')}
          onCancel={close}
          onConfirm={() => {
            eraseGame();
            stopMusic();
            close();
          }}
        />
      )}
    </div>
  );
};
