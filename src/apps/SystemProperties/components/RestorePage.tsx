import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { formatDiskSize, LocalDiskIcon, VIRTUAL_DRIVES } from '@/apps/Explorer/model';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import RestoreIcon from '@/assets/panels/system-restore.png';

/** Windows réserve au plus 12 % du disque aux points de restauration. */
const MAX_SHARE = 12;

interface RestorePageProps {
  windowId: string;
  isOff: boolean;
  /** Part du disque réservée, en pour cent. */
  share: number;
  onChange: (changes: { isOff?: boolean; share?: number }) => void;
}

/** Onglet « Restauration du système », pour un seul disque. */
export const RestorePage: React.FC<RestorePageProps> = ({ windowId, isOff, share, onChange }) => {
  const { t, i18n } = useTranslation('SystemProperties', { keyPrefix: 'restoring' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [isAsking, setIsAsking] = useState(false);
  const total = VIRTUAL_DRIVES.find(({ totalBytes }) => totalBytes)?.totalBytes ?? 0;
  const percent = (share / 100).toLocaleString(i18n.language, { style: 'percent' });

  return (
    <DialogPage size={[384, 367]}>
      <At box={[10, 11, 24, 32]}><img src={RestoreIcon} alt="" /></At>
      <At box={[52, 11, 324, 29]}>{t('note')}</At>
      <At box={[10, 57, 363, 16]}>
        <Checkbox label={t('turnOff')} checked={isOff} onChange={({ target }) => (target.checked ? setIsAsking(true) : onChange({ isOff: false }))} />
      </At>
      <PageGroup box={[10, 81, 363, 130]} label={t('usage')}>
        <At box={[21, 101, 342, 39]}>{t('usageNote')}</At>
        <At box={[32, 146, 321]}>{t('space')}</At>
        <At box={[32, 166, 28]}>{t('min')}</At>
        <At box={[62, 162, 210, 31]}>
          <input type="range" aria-label={t('space')} min={1} max={MAX_SHARE} disabled={isOff} value={share} onChange={({ target }) => onChange({ share: Number(target.value) })} />
        </At>
        <At box={[276, 166, 40]}>{t('max')}</At>
        <At box={[62, 193, 210]}>{`${percent} (${formatDiskSize((total * share) / 100)})`}</At>
      </PageGroup>
      <PageGroup box={[10, 228, 363, 132]} label={t('status')}>
        <At box={[21, 247, 16, 16]}><img src={LocalDiskIcon} alt="" width={16} height={16} /></At>
        <At box={[42, 249, 321]}>{`(C:)  ${t(isOff ? 'off' : 'monitoring')}`}</At>
      </PageGroup>
      {isAsking && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="question"
          message={t('confirmOff')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            setIsAsking(false);
            onChange({ isOff: true });
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setIsAsking(false)}
        />
      )}
    </DialogPage>
  );
};
