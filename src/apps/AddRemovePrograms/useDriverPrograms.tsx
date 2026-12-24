import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { RestartQuestion } from '@/apps/Administration/components/RestartQuestion';
import { uninstallDriver } from '@/common/drivers/install';
import { DEVICES, useDevicesStore } from '@/common/stores/devicesStore';
import { Button } from '@/components/atoms/Button/Button';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import ItemIcon from '@/assets/panels/programs-item.png';
import type { ListedProgram } from './components/ProgramList';

/** Pilotes de fabricants, qui se suppriment comme des programmes. */
const removable = [
  { id: 'gpu', name: 'NVIDIA Drivers', size: 42.1 },
  { id: 'sound-card', name: "Realtek AC'97 Audio", size: 18.6 },
  { id: 'nic', name: 'NVIDIA nForce Ethernet', size: 1.3 },
];

export const useDriverPrograms = (windowId: string): { rows: ListedProgram[]; dialogs: React.ReactNode } => {
  const { t, i18n } = useTranslation('AddRemovePrograms');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const drivers = useDevicesStore((state) => state.settings.drivers);
  const [asking, setAsking] = useState<(typeof removable)[number] | null>(null);
  const [isRestarting, setIsRestarting] = useState(false);

  const rows = removable.filter(({ id }) => drivers[id] !== null).map((driver): ListedProgram => ({
    id: `driver:${driver.id}`,
    name: driver.name,
    icon: ItemIcon,
    facts: [{ label: t('size'), value: `${driver.size.toLocaleString(i18n.language, { minimumFractionDigits: 2 })} ${t('megabytes')}` }],
    hint: t('removeHint'),
    action: <Button onClick={() => setAsking(driver)}>{t('remove')}</Button>,
  }));

  return {
    rows,
    dialogs: (
      <>
        {asking && (
          <MessageBox
            windowId={windowId}
            title={t('windowTitle')}
            icon="warning"
            message={t('confirmRemove', { name: asking.name, interpolation: { escapeValue: false } })}
            confirmLabel={tDialog('yes')}
            onConfirm={() => {
              setAsking(null);
              setIsRestarting(uninstallDriver(DEVICES.find(({ id }) => id === asking.id)!));
            }}
            cancelLabel={tDialog('no')}
            onCancel={() => setAsking(null)}
          />
        )}
        {isRestarting && <RestartQuestion windowId={windowId} onClose={() => setIsRestarting(false)} />}
      </>
    ),
  };
};
