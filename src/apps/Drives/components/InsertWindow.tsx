import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { mediumIcon } from '@/apps/Explorer/model';
import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { DRIVE_OF, FsMedium, isRecordable, pendingFiles, useFsStore } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { ejectMedium, insertMedium, openFormat } from '../actions';
import type { DriveLaunchArgs } from '../launchArgs';

/** « Insérer un disque » : la boîte de disquettes, de CD et la clé USB posées à côté du PC. */
export const InsertWindow: React.FC<SingleWindowProps<DriveLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'insert' });
  const { t: tMedia } = useTranslation('Drives', { keyPrefix: 'media' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const media = useFsStore((state) => state.media).filter(({ kind }) => !args?.drive || DRIVE_OF[kind] === args.drive);
  const [chosen, setChosen] = useState<string | null>(null);
  const selected = media.find(({ id }) => id === chosen) ?? media.find(({ isInserted }) => !isInserted) ?? media[0];
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  /** Un disque où l'on a écrit porte son nom de volume ; les autres, ce qu'annonce leur étiquette. */
  const stateOf = (medium: FsMedium): string => {
    if (medium.isInserted) return t('inDrive', { drive: DRIVE_OF[medium.kind] });
    if (!medium.root) return t('unformatted');
    if (pendingFiles(medium).length > 0) return t('pending');
    return isRecordable(medium) && medium.root.children.length === 0 ? t('blank') : medium.root.label ?? '';
  };
  const insert = (id: string) => {
    const medium = media.find((candidate) => candidate.id === id);
    if (!medium) return;
    close();
    if (!medium.isInserted) insertMedium(id);
    if (!args?.opens || medium.kind !== 'floppy') return;
    if (medium.root) openPath('A:\\');
    else openFormat('A:');
  };

  return (
    <DialogPage isDialog size={[380, 236]}>
      <At box={[12, 12, 356, 28]}>{args?.drive ? t('prompt', { drive: args.drive }) : t('promptAny')}</At>
      <At box={[12, 44, 356, 146]}>
        <DetailsList
          label={t('list')}
          columns={[{ label: t('disc'), width: 214 }, { label: t('state') }]}
          rows={media.map((medium) => ({ id: medium.id, icon: mediumIcon(medium), cells: [tMedia(medium.id.replace(/-\d+$/, '')), stateOf(medium)] }))}
          selected={selected?.id ?? null}
          onSelect={setChosen}
          onOpen={insert}
        />
      </At>
      <At box={[131, 201, 75, 23]}>
        <Button disabled={!selected || selected.isInserted} data-autofocus="" onClick={() => selected && insert(selected.id)}>{t('insert')}</Button>
      </At>
      <At box={[212, 201, 75, 23]}>
        <Button disabled={!selected?.isInserted} onClick={() => selected && ejectMedium(DRIVE_OF[selected.kind])}>{t('eject')}</Button>
      </At>
      <At box={[293, 201, 75, 23]}>
        <Button onClick={close}>{tDialog('cancel')}</Button>
      </At>
    </DialogPage>
  );
};
