import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { UpdatesPage } from '@/apps/Panels/components/UpdatesPage';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { editionName } from '@/common/network/hosts';
import { useComputerStore } from '@/common/stores/computerStore';
import { useSecurityStore } from '@/common/stores/securityStore';
import { changeService, serviceState, useServicesStore } from '@/common/stores/servicesStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import ComputerPicture from '@/assets/panels/system.png';
import { AdvancedPage } from './AdvancedPage';
import { HardwarePage } from './HardwarePage';
import { ComputerDraft, NamePage } from './NamePage';
import { RemotePage } from './RemotePage';
import { RestorePage } from './RestorePage';

const useRemoteStore = createSettingsStore<{ allowsRemote: boolean }>('mid-2000-pc-remote-v1', { allowsRemote: true });

/** Onglet « Général ». */
const GeneralPage: React.FC = () => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'about' });
  const user = useCurrentUser();
  const { owner, organization } = useComputerStore();
  const column = (title: string, top: number, first: number, lines: (string | undefined)[]) => (
    <>
      <At box={[194, top, 180]}>{title}</At>
      {lines.map((line, index) => (
        <At key={line} box={[212, first + Math.floor(index * 17.8), 165]}>{line}</At>
      ))}
    </>
  );
  return (
    <DialogPage size={[384, 354]}>
      <At box={[41, 41, 118, 113]}><img src={ComputerPicture} alt="" /></At>
      {column(t('system'), 18, 36, ['Microsoft Windows XP', editionName(), 'Version 2002', 'Service Pack 3'])}
      {column(t('registeredTo'), 115, 133, [owner || user?.name, ...(organization ? [organization] : []), '55274-640-1011873-23081'])}
      {column(t('computer'), 205, 223, ['AMD Athlon(tm) 64', 'Processor 4000+', t('speed'), t('memory'), t('addressExtension')])}
    </DialogPage>
  );
};

/** Rang de « Restauration du système » parmi les onglets. */
const RESTORE_TAB = 4;

/** « Propriétés système » : sept onglets sur deux rangées. */
export const SystemPropertiesMainWindow: React.FC<SingleWindowProps<{ tab?: string }>> = ({ windowId, args }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'tab' });
  const { change: changeComputer, ...identity } = useComputerStore();
  const [computer, setComputer] = useState<ComputerDraft>(identity);
  const updates = useSettingsDraft(useSecurityStore);
  const remote = useSettingsDraft(useRemoteStore);
  const { settings, change } = useSystemSettingsStore();
  const [share, setShare] = useState(settings.restoreShare);
  const [allowsDesktop, setAllowsDesktop] = useState(settings.allowsRemoteDesktop);
  const isRestoreOff = useServicesStore((state) => serviceState('srservice', state.settings.states).startup === 'disabled');
  const [restoreOff, setRestoreOff] = useState(isRestoreOff);
  const hasNewIdentity = (Object.keys(computer) as (keyof ComputerDraft)[]).some((key) => computer[key] !== identity[key]);

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasNewIdentity || updates.hasChanges || remote.hasChanges || restoreOff !== isRestoreOff || share !== settings.restoreShare || allowsDesktop !== settings.allowsRemoteDesktop}
      onApply={() => {
        changeComputer(computer);
        if (updates.hasChanges) updates.apply();
        remote.apply();
        change({ restoreShare: share, allowsRemoteDesktop: allowsDesktop });
        if (restoreOff !== isRestoreOff) changeService('srservice', { startup: restoreOff ? 'disabled' : 'auto', isRunning: !restoreOff });
      }}
      firstRow={4}
      initialTab={args?.tab === 'restore' ? RESTORE_TAB : 0}
      tabs={[
        { label: t('general'), content: <GeneralPage /> },
        { label: t('name'), content: <NamePage windowId={windowId} draft={computer} onEdit={(changes) => setComputer({ ...computer, ...changes })} /> },
        { label: t('hardware'), content: <HardwarePage windowId={windowId} /> },
        { label: t('advanced'), content: <AdvancedPage windowId={windowId} /> },
        {
          label: t('restore'),
          content: (
            <RestorePage
              windowId={windowId}
              isOff={restoreOff}
              share={share}
              onChange={(changes) => {
                if (changes.isOff !== undefined) setRestoreOff(changes.isOff);
                if (changes.share !== undefined) setShare(changes.share);
              }}
            />
          ),
        },
        { label: t('updates'), content: <UpdatesPage settings={updates.draft} onEdit={updates.edit} /> },
        { label: t('remote'), content: <RemotePage windowId={windowId} allowsRemote={remote.draft.allowsRemote} onChange={(allowsRemote) => remote.edit({ allowsRemote })} allowsDesktop={allowsDesktop} onDesktopChange={setAllowsDesktop} /> },
      ]}
    />
  );
};
