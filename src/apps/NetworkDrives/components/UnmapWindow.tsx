import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './networkDrives.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { driveLabel, drives, networkLetterOf } from '@/apps/Explorer/model';
import { useFsStore } from '@/common/fs';
import { unmapDrive } from '@/common/network/shares';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';

/** « Déconnecter les lecteurs réseau ». */
export const UnmapWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('NetworkDrives');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  useFsStore((state) => state.root);
  const mapped = drives().filter(({ target }) => target !== undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const disconnect = (id: string | null) => {
    const drive = mapped.find((candidate) => candidate.id === id);
    if (!drive) return;
    unmapDrive(networkLetterOf(drive));
    close();
  };
  return (
    <div className={styles.window}>
      <DialogPage isDialog size={[450, 325]}>
        <At box={[10, 11, 430, 13]}>{t('unmapPrompt')}</At>
        <At box={[10, 34, 429, 13]}>{t('unmapList')}</At>
        <At box={[10, 50, 429, 228]}>
          <DetailsList
            label={t('unmapList')}
            columns={[{ width: 250 }, {}]}
            rows={mapped.map((drive) => ({ id: drive.id, icon: drive.icon, cells: [driveLabel(drive), drive.target] }))}
            selected={chosen}
            onSelect={setChosen}
            onOpen={disconnect}
          />
        </At>
        <At box={[284, 291, 75, 23]}><Button disabled={chosen === null} onClick={() => disconnect(chosen)}>{tDialog('ok')}</Button></At>
        <At box={[364, 291, 75, 23]}><Button onClick={close}>{tDialog('cancel')}</Button></At>
      </DialogPage>
    </div>
  );
};
