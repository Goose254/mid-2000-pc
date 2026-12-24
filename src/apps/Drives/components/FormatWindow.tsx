import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { driveAt, driveLabel, systemFileSystem } from '@/apps/Explorer/model';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { DriveLetter, FsError, isValidLabel, mediumIn, useFsStore } from '@/common/fs';
import { playDriveNoise } from '@/common/sound/driveNoise';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { ProgressBar } from '@/components/atoms/ProgressBar/ProgressBar';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox, MessageIcon } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { askMedium } from '../actions';
import { bootDiskFiles } from '../bootDisk';
import type { DriveLaunchArgs } from '../launchArgs';
import { useProgress } from '@/common/utils/useProgress';

const UNITS = ['default', '512', '1024', '2048', '4096'];

/** Une disquette prend son temps ; en formatage rapide, seule sa table des fichiers est refaite. */
const durationOf = (drive: DriveLetter, isQuick: boolean): number => (drive === 'A:' ? 9000 : 6000) / (isQuick ? 4 : 1);

interface Message {
  icon: MessageIcon;
  text: string;
  /** « OK » et « Annuler » plutôt que « OK » seul. */
  onConfirm?: () => void;
  onClosed?: () => void;
}

/** « Formatage » d'une disquette ou d'une clé USB (`format.com`). */
export const FormatWindow: React.FC<SingleWindowProps<DriveLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Drives', { keyPrefix: 'format' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const drive = args?.drive ?? 'A:';
  const medium = useFsStore((state) => mediumIn(state.media, drive));
  const [label, setLabel] = useState(medium?.root?.label ?? '');
  const [unit, setUnit] = useState(UNITS[0]);
  const [isQuick, setIsQuick] = useState(false);
  const [isBootable, setIsBootable] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const target = driveAt(`${drive}\\`);
  const name = target ? driveLabel(target) : drive;
  const title = t('title', { name });
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { title }), [windowId, title]);

  useEffect(() => {
    if (!isRunning || drive !== 'A:') return;
    playDriveNoise('floppy');
    const timer = setInterval(() => playDriveNoise('floppy'), 1400);
    return () => clearInterval(timer);
  }, [isRunning, drive]);

  const progress = useProgress(isRunning, durationOf(drive, isQuick), () => {
    setIsRunning(false);
    try {
      useFsStore.getState().formatDrive(drive, isBootable ? '' : label.trim().toUpperCase(), isBootable ? bootDiskFiles(systemNow()) : []);
      tried(isBootable ? 'disquette-demarrage' : 'disquette-formater');
      setMessage({ icon: 'info', text: t('done') });
    } catch (error) {
      setMessage({ icon: 'error', text: t(error instanceof FsError && error.code === 'EREADONLYDISK' ? 'protected' : 'failed') });
    }
  });

  const start = () => {
    if (!medium) {
      setMessage({ icon: 'error', text: t(drive === 'C:' ? 'inUse' : 'empty', { drive }), onClosed: drive === 'C:' ? undefined : () => askMedium(drive) });
    } else if (!isValidLabel(label.trim(), medium.kind)) {
      setMessage({ icon: 'error', text: t('badLabel') });
    } else {
      setMessage({ icon: 'warning', text: t('warning'), onConfirm: () => setIsRunning(true) });
    }
  };
  const stop = () => {
    setIsRunning(false);
    setMessage({ icon: 'info', text: t('cancelled') });
  };

  return (
    <>
      <DialogPage isDialog size={[266, 369]}>
        <At box={[12, 11, 243]}>{t('capacity')}</At>
        <At box={[12, 28, 243, 21]}>
          <Select aria-label={t('capacity')} disabled={isRunning}>
            <option>{t(drive === 'A:' ? 'floppyCapacity' : drive === 'E:' ? 'usbCapacity' : 'diskCapacity')}</option>
          </Select>
        </At>
        <At box={[12, 58, 243]}>{t('fileSystem')}</At>
        <At box={[12, 75, 243, 21]}>
          <Select aria-label={t('fileSystem')} disabled={isRunning}>
            <option>{drive === 'C:' ? systemFileSystem() : 'FAT'}</option>
          </Select>
        </At>
        <At box={[12, 105, 243]}>{t('unit')}</At>
        <At box={[12, 122, 243, 21]}>
          <Select aria-label={t('unit')} value={unit} disabled={isRunning || isBootable} onChange={({ target: { value } }) => setUnit(value)}>
            {UNITS.map((value) => (
              <option key={value} value={value}>{value === 'default' ? t('defaultUnit') : t('bytes', { count: Number(value) })}</option>
            ))}
          </Select>
        </At>
        <At box={[12, 151, 243]}>{t('label')}</At>
        <At box={[12, 167, 243, 21]}>
          <Input aria-label={t('label')} value={label} maxLength={32} disabled={isRunning || isBootable} onChange={({ target: { value } }) => setLabel(value)} />
        </At>
        <PageGroup box={[12, 198, 243, 83]} label={t('options')}>
          <At box={[22, 219, 220, 16]}>
            <Checkbox label={t('quick')} checked={isQuick} disabled={isRunning || isBootable} onChange={({ target: { checked } }) => setIsQuick(checked)} />
          </At>
          <At box={[22, 237, 220, 16]}>
            <Checkbox label={t('compress')} checked={false} disabled onChange={() => undefined} />
          </At>
          <At box={[22, 255, 230, 16]}>
            <Checkbox
              label={t('bootDisk')}
              checked={isBootable}
              disabled={isRunning || drive !== 'A:'}
              onChange={({ target: { checked } }) => {
                setIsBootable(checked);
                if (checked) setIsQuick(false);
              }}
            />
          </At>
        </PageGroup>
        <At box={[12, 294, 243, 15]}>
          <ProgressBar value={progress} label={title} />
        </At>
        <At box={[94, 335, 75, 23]}>
          <Button disabled={isRunning} data-autofocus="" onClick={start}>{t('start')}</Button>
        </At>
        <At box={[178, 335, 75, 23]}>
          <Button onClick={isRunning ? stop : close}>{isRunning ? tDialog('cancel') : t('close')}</Button>
        </At>
      </DialogPage>
      {message && (
        <MessageBox
          windowId={windowId}
          title={title}
          icon={message.icon}
          message={message.text}
          confirmLabel={tDialog('ok')}
          onConfirm={() => {
            setMessage(null);
            message.onConfirm?.();
            message.onClosed?.();
          }}
          {...(message.onConfirm && { cancelLabel: tDialog('cancel'), onCancel: () => setMessage(null) })}
        />
      )}
    </>
  );
};
