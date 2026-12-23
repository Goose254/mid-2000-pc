import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './system.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { currentMachine, MACHINES } from '@/common/network/machine';
import { useComputerStore } from '@/common/stores/computerStore';
import { SystemSettings, useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import RemoteIcon from '@/assets/panels/system-remote.png';

const LENGTHS = Array.from({ length: 99 }, (_, index) => index + 1);

interface RemotePageProps {
  windowId: string;
  allowsRemote: boolean;
  onChange: (allowsRemote: boolean) => void;
  allowsDesktop: boolean;
  onDesktopChange: (allowsDesktop: boolean) => void;
}

/** Onglet « Utilisation à distance » : l'Édition familiale n'a pas de Bureau à distance. */
export const RemotePage: React.FC<RemotePageProps> = ({ windowId, allowsRemote, onChange, allowsDesktop, onDesktopChange }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'remoteUse' });
  const [isOpen, setIsOpen] = useState(false);
  const name = useComputerStore((state) => state.name);
  return (
    <DialogPage size={[418, 367]}>
      <At box={[9, 10, 32, 32]}><img src={RemoteIcon} alt="" /></At>
      <At box={[46, 10, 362, 37]}>{t('note')}</At>
      <PageGroup box={[9, 55, 402, 112]} label={t('assistance')}>
        <At box={[18, 76, 387, 16]} className={styles.oneLine}><Checkbox label={t('allow')} checked={allowsRemote} onChange={({ target }) => onChange(target.checked)} /></At>
        <At box={[34, 98, 366, 23]}>
          {t('more')} <PageLink onClick={() => openHelp('remote')}>{t('moreLink')}</PageLink>.
        </At>
        <At box={[308, 127, 93, 23]}><Button disabled={!allowsRemote} onClick={() => setIsOpen(true)}>{t('advanced')}</Button></At>
      </PageGroup>
      {MACHINES[currentMachine()].isProfessional && (
        <PageGroup box={[9, 184, 402, 118]} label={t('desktop')}>
          <At box={[18, 205, 387, 16]} className={styles.oneLine}><Checkbox label={t('allowDesktop')} checked={allowsDesktop} onChange={({ target }) => onDesktopChange(target.checked)} /></At>
          <At box={[36, 228, 366]}>{t('fullName')}</At>
          <At box={[36, 244, 366]}>{name}</At>
          <At box={[34, 270, 366]}>
            {t('more')} <PageLink onClick={() => openHelp('salon')}>{t('desktopLink')}</PageLink>.
          </At>
        </PageGroup>
      )}
      {isOpen && <AssistanceDialog windowId={windowId} onClose={() => setIsOpen(false)} />}
    </DialogPage>
  );
};

/** « Paramètres de l'Assistance à distance ». */
const AssistanceDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'remoteUse' });
  const { settings, change } = useSystemSettingsStore();
  const [allowsControl, setAllowsControl] = useState(settings.allowsControl);
  const [invitationLength, setLength] = useState(settings.invitationLength);
  const [invitationUnit, setUnit] = useState(settings.invitationUnit);
  return (
    <PageDialog
      windowId={windowId}
      title={t('settingsTitle')}
      size={[446, 245]}
      ok={[237, 213]}
      cancel={[321, 213]}
      onSubmit={() => change({ allowsControl, invitationLength, invitationUnit })}
      onClose={onClose}
    >
      <At box={[20, 15, 415]}>{t('limits')}</At>
      <PageGroup box={[20, 36, 412, 80]} label={t('control')}>
        <At box={[36, 55, 380, 21]}><Checkbox label={t('allowControl')} checked={allowsControl} onChange={({ target }) => setAllowsControl(target.checked)} /></At>
      </PageGroup>
      <PageGroup box={[20, 127, 412, 78]} label={t('invitations')}>
        <At box={[36, 148, 390]}>{t('length')}</At>
        <At box={[36, 169, 63]}>
          <Select aria-label={t('length')} value={invitationLength} onChange={({ target }) => setLength(Number(target.value))}>
            {LENGTHS.map((length) => <option key={length} value={length}>{length}</option>)}
          </Select>
        </At>
        <At box={[118, 169, 81]}>
          <Select aria-label={t('unit')} value={invitationUnit} onChange={({ target }) => setUnit(target.value as SystemSettings['invitationUnit'])}>
            {(['minutes', 'hours', 'days'] as const).map((unit) => <option key={unit} value={unit}>{t(unit)}</option>)}
          </Select>
        </At>
      </PageGroup>
    </PageDialog>
  );
};
