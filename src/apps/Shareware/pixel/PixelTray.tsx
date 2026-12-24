import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { TrayIcon } from '@/components/organisms/Taskbar/TrayIcon';
import { sharewareOf } from '../catalog';
import { PixelMenu } from './PixelMenu';
import { give } from './pixelStore';

/** Icône près de l'horloge : un double-clic, et elle accourt. */
export const PixelTray: React.FC<{ icon: string; onQuit: () => void }> = ({ icon, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'pixel' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [isAbout, setIsAbout] = useState(false);
  return (
    <>
      <TrayIcon id="pixel" icon={icon} title={t('tray')} onOpen={() => give('call')} menu={<PixelMenu onAbout={() => setIsAbout(true)} onQuit={onQuit} />} />
      {isAbout && <MessageBox title={t('about')} icon="info" message={t('aboutText', { version: sharewareOf('pixel').version })} confirmLabel={tDialog('ok')} onConfirm={() => setIsAbout(false)} />}
    </>
  );
};
