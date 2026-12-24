import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './winChat.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { fontStyle } from '@/apps/Notepad/font';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import AnswerIcon from '@/assets/network/chat-answer.png';
import DialIcon from '@/assets/network/chat-dial.png';
import HangUpIcon from '@/assets/network/chat-hang-up.png';
import IdleIcon from '@/assets/icons/winchat-idle.png';
import RingingIcon from '@/assets/icons/winchat-ringing.png';
import TalkingIcon from '@/assets/icons/winchat-talking.png';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { ColorDialog } from '@/components/organisms/ColorDialog/ColorDialog';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FontDialog } from '@/components/organisms/FontDialog/FontDialog';
import { answer, hangUp, sendText, useChatSettingsStore, useChatStore } from '../conversation';
import { DialDialog, PreferencesDialog } from './ChatDialogs';

const ICONS = { idle: IdleIcon, calling: IdleIcon, called: RingingIcon, connected: TalkingIcon };

/** Fenêtre de « Conversation » : ce qu'on tape, et ce que l'autre est en train de taper. */
export const WinChatMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('WinChat');
  const { t: tCommon } = useTranslation();
  const { phase, peer, mine, theirs, status } = useChatStore();
  const { settings, change } = useChatSettingsStore();
  const [dialog, setDialog] = useState<'dial' | 'preferences' | 'font' | 'color' | 'about' | null>(null);
  const mineRef = useRef<HTMLTextAreaElement>(null);
  const isConnected = phase === 'connected';
  const close = () => setDialog(null);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      title: phase === 'idle' ? tCommon('apps.winChat') : t('titleWith', { name: peer }),
      icon: <img src={ICONS[phase]} alt="" />,
    });
  }, [windowId, phase, peer, t, tCommon]);

  useEffect(() => {
    if (isConnected) mineRef.current?.focus();
  }, [isConnected]);

  /** Une nouvelle police se voit aussitôt chez l'autre. */
  const restyle = (changes: Partial<typeof settings>) => {
    change(changes);
    sendText(mine);
  };

  /** Les commandes d'Edition portent sur le texte où est le curseur. */
  const edit = (command: 'cut' | 'copy' | 'selectAll') => {
    const active = document.activeElement;
    const pane = active instanceof HTMLTextAreaElement ? active : mineRef.current;
    pane?.focus();
    if (command === 'selectAll') pane?.select();
    else document.execCommand(command);
  };
  const paste = async () => {
    const pane = mineRef.current;
    const text = await navigator.clipboard?.readText().catch(() => '');
    if (!pane || !text) return;
    pane.setRangeText(text, pane.selectionStart, pane.selectionEnd, 'end');
    sendText(pane.value);
  };

  const tools = [
    { name: 'dial', icon: DialIcon, isEnabled: phase === 'idle', onClick: () => setDialog('dial') },
    { name: 'answer', icon: AnswerIcon, isEnabled: phase === 'called', onClick: answer },
    { name: 'hang-up', icon: HangUpIcon, isEnabled: phase !== 'idle', onClick: hangUp },
  ];
  const [dialTool, answerTool, hangUpTool] = tools;
  const menus = [
    {
      label: t('menu.conversation'),
      items: [
        { label: t('menu.dial'), disabled: !dialTool.isEnabled, onClick: dialTool.onClick },
        { label: t('menu.answer'), disabled: !answerTool.isEnabled, onClick: answer },
        { label: t('menu.hangUp'), disabled: !hangUpTool.isEnabled, onClick: hangUp },
        null,
        { label: t('menu.quit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
      ],
    },
    {
      label: t('menu.edit'),
      items: [
        { label: t('menu.cut'), info: 'Ctrl+X', disabled: !isConnected, onClick: () => edit('cut') },
        { label: t('menu.copy'), info: 'Ctrl+C', onClick: () => edit('copy') },
        { label: t('menu.paste'), info: 'Ctrl+V', disabled: !isConnected, onClick: () => void paste() },
        null,
        { label: t('menu.selectAll'), onClick: () => edit('selectAll') },
      ],
    },
    {
      label: t('menu.options'),
      items: [
        { label: t('menu.preferences'), onClick: () => setDialog('preferences') },
        { label: t('menu.font'), onClick: () => setDialog('font') },
        { label: t('menu.color'), onClick: () => setDialog('color') },
        null,
        { label: t('menu.toolbar'), mark: settings.showsToolbar && ('check' as const), onClick: () => change({ showsToolbar: !settings.showsToolbar }) },
        { label: t('menu.statusBar'), mark: settings.showsStatusBar && ('check' as const), onClick: () => change({ showsStatusBar: !settings.showsStatusBar }) },
        null,
        { label: t('menu.sound'), mark: settings.hasSound && ('check' as const), onClick: () => change({ hasSound: !settings.hasSound }) },
      ],
    },
    { label: '?', items: [{ label: t('menu.help'), onClick: () => openHelp() }, null, { label: t('menu.about'), onClick: () => setDialog('about') }] },
  ];

  const ownStyle = { ...fontStyle(settings.font), background: settings.color };
  const theirStyle = theirs && !settings.usesLocalFont ? { ...fontStyle(theirs.font), background: theirs.color } : ownStyle;

  return (
    <div className={styles.chat}>
      <MenuBar menus={menus} lastToolbar={!settings.showsToolbar} />
      {settings.showsToolbar && (
        <WindowToolbar lastToolbar>
          {tools.map(({ name, icon, isEnabled, onClick }) => (
            <button key={name} type="button" className={styles.tool} title={t(`tip.${name}`)} aria-label={t(`tip.${name}`)} disabled={!isEnabled} onClick={onClick}>
              <img src={icon} alt="" />
            </button>
          ))}
        </WindowToolbar>
      )}
      <div className={`${styles.panes} ${settings.isStacked ? '' : styles.sideBySide}`}>
        <textarea ref={mineRef} className={styles.pane} style={ownStyle} aria-label={t('mine')} spellCheck={false} readOnly={!isConnected} value={mine} onChange={({ target }) => sendText(target.value)} />
        <textarea className={styles.pane} style={theirStyle} aria-label={t('theirs')} spellCheck={false} readOnly value={theirs?.text ?? ''} />
      </div>
      {settings.showsStatusBar && (
        <WindowStatusBar>
          <StatusBarItem>{status ? t(`status.${status}`, { name: peer }) : ''}</StatusBarItem>
        </WindowStatusBar>
      )}

      {dialog === 'dial' && <DialDialog windowId={windowId} onClose={close} />}
      {dialog === 'preferences' && <PreferencesDialog windowId={windowId} onClose={close} />}
      {dialog === 'font' && <FontDialog windowId={windowId} font={settings.font} onSubmit={(font) => restyle({ font })} onClose={close} />}
      {dialog === 'color' && <ColorDialog windowId={windowId} color={settings.color} onSelect={(color) => restyle({ color })} onClose={close} />}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('menu.about').replace('...', '')} program={tCommon('apps.winChat')} icon={IdleIcon} onClose={close} />}
    </div>
  );
};
