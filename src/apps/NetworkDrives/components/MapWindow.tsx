import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './networkDrives.module.scss';

import { openPath } from '@/apps/openPath';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { sharesOf } from '@/apps/Explorer/systemFolders';
import { isNetworkPath, NETWORK_DRIVES, NetworkLetter, useFsStore } from '@/common/fs';
import { visibleHosts } from '@/common/network/hosts';
import { mapDrive } from '@/common/network/shares';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { FolderPicker } from '@/components/organisms/FolderPicker/FolderPicker';
import Banner from '@/assets/network/map-drive.png';
import type { MapDriveLaunchArgs } from '../launchArgs';

/** « Connecter un lecteur réseau » : une lettre pour un dossier partagé. */
export const MapWindow: React.FC<SingleWindowProps<MapDriveLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('NetworkDrives');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { drives } = useFsStore((state) => state.network);
  const [letter, setLetter] = useState<NetworkLetter>(() => NETWORK_DRIVES.find((candidate) => !drives[candidate]) ?? NETWORK_DRIVES[0]);
  const [path, setPath] = useState(args?.path ?? '');
  const [isKept, setIsKept] = useState(true);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [message, setMessage] = useState<{ text: string; onConfirm?: () => void } | null>(null);
  const known = visibleHosts().flatMap((host) => sharesOf(host).map((share) => `\\\\${host.name}\\${share}`));
  const target = path.trim().replace(/\\+$/, '');
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const connect = () => {
    mapDrive(letter, target, isKept);
    close();
    openPath(`${letter}\\`);
  };
  const finish = () => {
    if (target === '') return;
    if (!/^\\\\[^\\]+\\[^\\]/.test(target)) setMessage({ text: t('badFolder') });
    else if (useFsStore.getState().stat(target)?.type !== 'folder') setMessage({ text: t('notFound', { path: target }) });
    else if (drives[letter]) setMessage({ text: t('replace', { letter, current: drives[letter], path: target }), onConfirm: connect });
    else connect();
  };

  return (
    <div className={styles.window} onKeyDown={(event) => event.key === 'Enter' && !(event.target instanceof HTMLButtonElement) && !message && !isBrowsing && finish()}>
      <DialogPage isDialog size={[540, 298]}>
        <At box={[0, 0, 132, 255]}><img src={Banner} alt="" draggable={false} /></At>
        <At box={[150, 11, 374, 39]}>{t('intro')}</At>
        <At box={[150, 62, 374, 26]}>{t('prompt')}</At>
        <At box={[150, 97, 48]}>{t('drive')}</At>
        <At box={[200, 94, 240, 21]}>
          <Select aria-label={t('drive')} value={letter} onChange={(event) => setLetter(event.target.value as NetworkLetter)}>
            {NETWORK_DRIVES.map((candidate) => (
              <option key={candidate} value={candidate}>{drives[candidate] ? `${candidate}  ${drives[candidate]}` : candidate}</option>
            ))}
          </Select>
        </At>
        <At box={[150, 123, 48]}>{t('folder')}</At>
        <At box={[200, 120, 240, 21]}>
          <Input
            data-autofocus=""
            aria-label={t('folder')}
            value={path}
            hasDropdown
            dropdownOptions={known}
            onDropdownValueSelect={setPath}
            onChange={(event) => setPath(event.target.value)}
          />
        </At>
        <At box={[458, 120, 70, 23]}><Button onClick={() => setIsBrowsing(true)}>{t('browse')}</Button></At>
        <At box={[200, 148, 234, 13]}>{t('example')}</At>
        <At box={[200, 169, 280, 16]}><Checkbox label={t('reconnect')} checked={isKept} onChange={({ target: box }) => setIsKept(box.checked)} /></At>
        <At box={[0, 255, 540, 2]} className={styles.line} />
        <At box={[374, 266, 75, 23]}><Button disabled={target === ''} onClick={finish}>{t('finish')}</Button></At>
        <At box={[456, 266, 75, 23]}><Button onClick={close}>{tDialog('cancel')}</Button></At>
      </DialogPage>
      {isBrowsing && (
        <FolderPicker
          windowId={windowId}
          title={t('browseTitle')}
          message={t('browseText')}
          confirmLabel={tDialog('ok')}
          isAllowed={isNetworkPath}
          onSelect={(chosen) => {
            setPath(chosen);
            setIsBrowsing(false);
          }}
          onClose={() => setIsBrowsing(false)}
        />
      )}
      {message && (
        <MessageBox
          windowId={windowId}
          title={t('mapTitle')}
          icon={message.onConfirm ? 'warning' : 'error'}
          message={message.text}
          confirmLabel={tDialog(message.onConfirm ? 'yes' : 'ok')}
          cancelLabel={message.onConfirm && tDialog('no')}
          onConfirm={() => {
            setMessage(null);
            message.onConfirm?.();
          }}
          onCancel={() => setMessage(null)}
        />
      )}
    </div>
  );
};
