import React from 'react';
import { useTranslation } from 'react-i18next';

import type { MailLaunchArgs } from '@/apps/Mail/main';
import { driveLabel, drives, SPECIAL_PATHS } from '@/apps/Explorer/model';
import CompressedIcon from '@/assets/icons/compressed-folder.svg';
import DesktopIcon from '@/assets/icons/desktop-place.svg';
import DocumentsIcon from '@/assets/icons/my-documents.svg';
import MailIcon from '@/assets/icons/mail-addresses.svg';
import { askMedium } from '@/apps/Drives/actions';
import { getBaseName, isRecordable, useFsStore } from '@/common/fs';
import { compressFiles, createShortcuts, fsErrorMessage } from '@/common/fs/operations';
import { useAppsStore } from '@/common/stores/appsStore';
import { startTransfer } from '@/common/stores/fileJobsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';

interface SendToMenuProps {
  paths: string[];
  /** Reçoit l'erreur à montrer, ou `null` si tout est passé. */
  onDone: (error: string | null) => void;
}

/** « Envoyer vers » : le Bureau, un correspondant, un dossier compressé, Mes documents et les lecteurs amovibles. */
export const SendToMenu: React.FC<SendToMenuProps> = ({ paths, onDone }) => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const fs = useFsStore.getState();
  const files = paths.filter((path) => fs.stat(path)?.type === 'file');
  const attachFiles = () => {
    const attachments = files.map((path) => ({ name: getBaseName(path), size: fs.stat(path)?.size ?? 0, content: fs.readFile(path), dataUrl: fs.readImage(path)?.match(/^data:.*/s)?.[0] }));
    void useAppsStore.getState().launchApp('msimn.exe', {
      subject: t('mail.subject', { names: attachments.map(({ name }) => name).join(', ') }),
      body: t('mail.body', { count: attachments.length, names: attachments.map(({ name }) => name).join('\n') }),
      attachments,
    } satisfies MailLaunchArgs);
  };
  const compress = () => {
    try {
      compressFiles(paths);
    } catch (error) {
      onDone(fsErrorMessage(error));
    }
  };
  // Un CD pressé n'accepte rien : il n'est pas proposé.
  const removable = drives().filter(({ id, medium }) => id !== 'C' && (id !== 'D' || (medium && isRecordable(medium))));
  return (
    <MenuItem label={t('menu.file.sendTo')} disabled={paths.length === 0}>
      <FloatingMenu>
        <MenuItem label={t('menu.file.sendToDesktop')} icon={DesktopIcon} onClick={() => onDone(createShortcuts(paths, SPECIAL_PATHS.desktop))} />
        <MenuItem label={t('menu.file.sendToMail')} icon={MailIcon} disabled={files.length === 0} onClick={attachFiles} />
        <MenuItem label={t('menu.file.sendToZip')} icon={CompressedIcon} onClick={compress} />
        <MenuItem label={tCommon('places.myDocuments')} icon={DocumentsIcon} onClick={() => startTransfer(paths, SPECIAL_PATHS.myDocuments, 'copy', onDone)} />
        {removable.map((drive) => (
          <MenuItem
            key={drive.id}
            label={driveLabel(drive)}
            icon={drive.icon}
            onClick={() => (drive.medium ? startTransfer(paths, `${drive.id}:\\`, 'copy', onDone) : askMedium(drive.id === 'A' ? 'A:' : 'D:'))}
          />
        ))}
      </FloatingMenu>
    </MenuItem>
  );
};
