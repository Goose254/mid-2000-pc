import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wizards.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import ShortcutPicture from '@/assets/drives/wizard-shortcut.png';
import ProgramIcon from '@/assets/icons/program.svg';
import { isValidName, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { Wizard, WizardPage } from '@/components/organisms/Wizard/Wizard';
import type { ShortcutLaunchArgs } from '../launchArgs';
import { findTarget, shortcutPath, writeShortcut } from '../shortcut';

/** Assistant « Création d'un raccourci » (Nouveau > Raccourci). */
export const ShortcutWindow: React.FC<SingleWindowProps<ShortcutLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('ShellWizards', { keyPrefix: 'shortcut' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [location, setLocation] = useState('');
  const [name, setName] = useState('');
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [message, setMessage] = useState<{ text: string; onConfirm?: () => void } | null>(null);
  const dir = args?.dir || SPECIAL_PATHS.desktop;

  const save = () => {
    const found = findTarget(location);
    if (!found) return;
    try {
      writeShortcut(dir, name, found.target);
      if (/^https?:|^www\./i.test(location.trim())) tried('raccourci-vers-site');
      useWindowsStore.getState().closeWindow(windowId);
    } catch (error) {
      setMessage({ text: `${t('failed')}\n\n${fsErrorMessage(error)}` });
    }
  };

  const pages: WizardPage[] = [
    {
      title: t('title'),
      isCover: true,
      canGoOn: location.trim() !== '',
      onNext: () => {
        const found = findTarget(location);
        if (!found) {
          setMessage({ text: t('missing', { name: location.trim() }) });
          return false;
        }
        setName(found.name);
        return true;
      },
      content: (
        <>
          <p>{t('intro')}</p>
          <div className={styles.field}>
            <label htmlFor={`${windowId}-location`}>{t('location')}</label>
            <div className={styles.row}>
              <Input id={`${windowId}-location`} value={location} autoFocus onChange={({ target }) => setLocation(target.value)} />
              <Button type="button" onClick={() => setIsBrowsing(true)}>{t('browse')}</Button>
            </div>
          </div>
          <p>{t('next')}</p>
        </>
      ),
    },
    {
      title: t('nameTitle'),
      isCover: true,
      canGoOn: name.trim() !== '',
      onNext: () => {
        if (!isValidName(name.trim())) setMessage({ text: t('badName') });
        else if (useFsStore.getState().exists(shortcutPath(dir, name))) setMessage({ text: t('exists', { name: name.trim() }), onConfirm: save });
        else save();
        return false;
      },
      content: (
        <>
          <label className={styles.field}>
            {t('name')}
            <Input value={name} maxLength={200} autoFocus onFocus={({ target }) => target.select()} onChange={({ target }) => setName(target.value)} />
          </label>
          <p>{t('finish')}</p>
        </>
      ),
    },
  ];

  return (
    <>
      <Wizard windowId={windowId} icon={ProgramIcon} picture={ShortcutPicture} pages={pages} onFinish={() => {}} />
      {isBrowsing && (
        <FileDialog
          windowId={windowId}
          mode="open"
          isBrowse
          initialDirectory={SPECIAL_PATHS.myDocuments}
          filters={[{ label: t('allFiles') }]}
          onSelect={(path) => {
            setLocation(path);
            setIsBrowsing(false);
          }}
          onClose={() => setIsBrowsing(false)}
        />
      )}
      {message && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon={message.onConfirm ? 'question' : 'warning'}
          message={message.text}
          confirmLabel={tDialog(message.onConfirm ? 'yes' : 'ok')}
          onConfirm={() => {
            setMessage(null);
            message.onConfirm?.();
          }}
          {...(message.onConfirm && { cancelLabel: tDialog('no'), onCancel: () => setMessage(null) })}
        />
      )}
    </>
  );
};
