import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BOOT_INI_PATH, bootTimeout, hideBootList, setBootTimeout } from '@/common/bootIni';
import { useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { DumpKind, useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';

const DUMPS: DumpKind[] = ['none', 'small', 'kernel', 'full'];
const clamp = (seconds: number) => Math.min(999, Math.max(0, Math.round(seconds) || 0));

/** « Démarrage et récupération » : le délai s'écrit dans `boot.ini`. */
export const StartupDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'startup' });
  const { settings, change } = useSystemSettingsStore();
  const [draft, setDraft] = useState(() => {
    const { showsRecovery, recoveryDelay, logsFailure, alertsAdmin, restarts, dump, overwritesDump } = settings;
    return { showsRecovery, recoveryDelay, logsFailure, alertsAdmin, restarts, dump, overwritesDump };
  });
  const edit = (changes: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...changes }));
  const fs = useFsStore.getState();
  const [boot] = useState(() => (fs.exists(BOOT_INI_PATH) ? fs.readFile(BOOT_INI_PATH) : ''));
  const [showsList, setShowsList] = useState(bootTimeout(boot) > 0);
  const [delay, setDelay] = useState(bootTimeout(boot) || 30);

  const submit = () => {
    change(draft);
    const next = showsList ? setBootTimeout(boot, delay) : hideBootList(boot);
    if (boot && next !== boot) fs.writeFile(BOOT_INI_PATH, next);
  };
  const check = (key: 'logsFailure' | 'alertsAdmin' | 'restarts' | 'overwritesDump', disabled = false) => (
    <Checkbox label={t(key)} disabled={disabled} checked={draft[key]} onChange={({ target }) => edit({ [key]: target.checked })} />
  );

  return (
    <PageDialog windowId={windowId} title={t('title')} size={[416, 458]} ok={[248, 424]} cancel={[330, 424]} onSubmit={submit} onClose={onClose}>
      <PageGroup box={[10, 20, 394, 154]} label={t('system')}>
        <At box={[21, 42, 336]}>{t('defaultSystem')}</At>
        <At box={[21, 60, 336]}>
          <Select aria-label={t('defaultSystem')} value="xp">
            <option value="xp">{'"Microsoft Windows XP" /noexecute=optin /fastdetect'}</option>
          </Select>
        </At>
        <At box={[21, 91, 270, 16]}><Checkbox label={t('showList')} disabled={!boot} checked={showsList} onChange={({ target }) => setShowsList(target.checked)} /></At>
        <At box={[294, 88, 34, 20]}><Input aria-label={t('showList')} disabled={!showsList || !boot} value={String(delay)} onChange={({ target }) => setDelay(clamp(Number(target.value)))} /></At>
        <At box={[329, 88, 16, 20]}><Spinner label={t('showList')} onStep={(step) => showsList && setDelay(clamp(delay + step))} /></At>
        <At box={[348, 91, 50]}>{t('seconds')}</At>
        <At box={[21, 113, 270, 16]}><Checkbox label={t('showRecovery')} checked={draft.showsRecovery} onChange={({ target }) => edit({ showsRecovery: target.checked })} /></At>
        <At box={[294, 112, 34, 20]}><Input aria-label={t('showRecovery')} disabled={!draft.showsRecovery} value={String(draft.recoveryDelay)} onChange={({ target }) => edit({ recoveryDelay: clamp(Number(target.value)) })} /></At>
        <At box={[329, 112, 16, 20]}><Spinner label={t('showRecovery')} onStep={(step) => draft.showsRecovery && edit({ recoveryDelay: clamp(draft.recoveryDelay + step) })} /></At>
        <At box={[348, 114, 50]}>{t('seconds')}</At>
        <At box={[21, 145, 295]}>{t('editNote')}</At>
        <At box={[322, 141, 75, 23]}>
          <Button disabled={!boot} onClick={() => void useAppsStore.getState().launchApp('notepad.exe', { path: BOOT_INI_PATH } satisfies DocumentLaunchArgs)}>{t('edit')}</Button>
        </At>
      </PageGroup>
      <PageGroup box={[10, 184, 394, 228]} label={t('failure')}>
        <At box={[21, 205, 340, 16]}>{check('logsFailure')}</At>
        <At box={[21, 228, 340, 16]}>{check('alertsAdmin')}</At>
        <At box={[21, 250, 340, 16]}>{check('restarts')}</At>
        <PageGroup box={[18, 275, 380, 124]} label={t('debugging')}>
          <At box={[32, 299, 226]}>
            <Select aria-label={t('debugging')} value={draft.dump} onChange={({ target }) => edit({ dump: target.value as DumpKind })}>
              {DUMPS.map((kind) => <option key={kind} value={kind}>{t(`dump.${kind}`)}</option>)}
            </Select>
          </At>
          <At box={[32, 325, 300]}>{t(draft.dump === 'small' ? 'smallFolder' : 'dumpFile')}</At>
          <At box={[32, 344, 230, 20]}><Input aria-label={t('dumpFile')} readOnly disabled={draft.dump === 'none'} value={draft.dump === 'small' ? '%SystemRoot%\\Minidump' : '%SystemRoot%\\MEMORY.DMP'} /></At>
          <At box={[33, 374, 306, 16]}>{check('overwritesDump', draft.dump === 'none' || draft.dump === 'small')}</At>
        </PageGroup>
      </PageGroup>
    </PageDialog>
  );
};
