import React from 'react';
import { useTranslation } from 'react-i18next';

import type { Device } from '@/common/stores/deviceCatalog';
import { removeDevice } from '@/common/stores/devicesStore';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { CLASS_ICONS } from '../devices/deviceIcons';
import { useDeviceTexts } from '../devices/useDeviceTexts';

interface UninstallDialogProps {
  windowId: string;
  device: Device;
  onRemoved: () => void;
  onClose: () => void;
}

/** « Confirmation de la suppression du périphérique ». */
export const UninstallDialog: React.FC<UninstallDialogProps> = ({ windowId, device, onRemoved, onClose }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.removal' });
  const { nameOf } = useDeviceTexts();
  return (
    <PageDialog
      windowId={windowId}
      title={t('title')}
      size={[336, 197]}
      ok={[165, 162]}
      cancel={[249, 162]}
      onSubmit={() => {
        removeDevice(device.id);
        onRemoved();
        return false;
      }}
      onClose={onClose}
    >
      <At box={[11, 11, 32, 32]}><img src={CLASS_ICONS[device.class]} alt="" width={32} height={32} /></At>
      <At box={[56, 20, 270]}>{nameOf(device)}</At>
      <At box={[11, 68, 314]}>{t('text')}</At>
    </PageDialog>
  );
};
