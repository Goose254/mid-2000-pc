import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './system.module.scss';

import { BOOT_INI_PATH, bootTimeout, setBootTimeout } from '@/common/bootIni';
import { useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { useEffectsStore, VISUAL_EFFECTS, VisualEffect } from '@/common/stores/effectsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';

export type AdvancedKind = 'performance' | 'startup' | 'variables';

const VARIABLES = [
  ['ComSpec', 'C:\\WINDOWS\\system32\\cmd.exe'],
  ['NUMBER_OF_PROCESSORS', '1'],
  ['OS', 'Windows_NT'],
  ['Path', 'C:\\WINDOWS\\system32;C:\\WINDOWS'],
  ['PATHEXT', '.COM;.EXE;.BAT;.CMD'],
  ['PROCESSOR_ARCHITECTURE', 'x86'],
  ['TEMP', 'C:\\WINDOWS\\Temp'],
  ['USERPROFILE', 'C:\\Documents and Settings\\Utilisateur'],
  ['windir', 'C:\\WINDOWS'],
];

/** Boîtes ouvertes par l'onglet « Avancé » de « Propriétés système ». */
export const AdvancedDialog: React.FC<{ windowId: string; kind: AdvancedKind; onClose: () => void }> = ({ windowId, kind, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'dialog' });
  const { settings, change } = useEffectsStore();
  const [off, setOff] = useState<VisualEffect[]>(settings.off);
  const fs = useFsStore.getState();
  const [boot, setBoot] = useState(() => (fs.exists(BOOT_INI_PATH) ? fs.readFile(BOOT_INI_PATH) : ''));

  const submit = () => {
    if (kind === 'performance') change({ off });
    if (kind === 'startup' && boot && boot !== fs.readFile(BOOT_INI_PATH)) fs.writeFile(BOOT_INI_PATH, boot);
  };
  const isCustom = off.length > 0 && off.length < VISUAL_EFFECTS.length;

  return (
    <FormDialog windowId={windowId} title={t(kind)} onSubmit={submit} onClose={onClose}>
      <div className={styles.dialog}>
        {kind === 'performance' && (
          <>
            <p>{t('visual')}</p>
            <Radio name="effects" label={t('best')} checked={off.length === 0} onChange={() => setOff([])} />
            <Radio name="effects" label={t('fastest')} checked={off.length === VISUAL_EFFECTS.length} onChange={() => setOff([...VISUAL_EFFECTS])} />
            <Radio name="effects" label={t('custom')} checked={isCustom} onChange={() => setOff(['animations'])} />
            <div className={styles.effects}>
              {VISUAL_EFFECTS.map((effect) => (
                <Checkbox
                  key={effect}
                  label={t(`effect.${effect}`)}
                  checked={!off.includes(effect)}
                  onChange={({ target }) => setOff(target.checked ? off.filter((other) => other !== effect) : [...off, effect])}
                />
              ))}
            </div>
          </>
        )}
        {kind === 'startup' && (
          <>
            <label>
              {t('defaultSystem')}
              <Input readOnly value={'"Microsoft Windows XP" /noexecute=optin /fastdetect'} />
            </label>
            <label className={styles.timeout}>
              {t('timeout')}
              <Input type="number" min={3} max={999} disabled={!boot} value={bootTimeout(boot)} onChange={({ target }) => setBoot(setBootTimeout(boot, Number(target.value)))} />
              {t('seconds')}
            </label>
            <p>{t('editManually')}</p>
            <div className={styles.end}>
              <Button type="button" disabled={!boot} onClick={() => useAppsStore.getState().launchApp('notepad.exe', { path: BOOT_INI_PATH } satisfies DocumentLaunchArgs)}>
                {t('edit')}
              </Button>
            </div>
          </>
        )}
        {kind === 'variables' && (
          <div className={styles.variables} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>{t('variable')}</th>
                  <th>{t('value')}</th>
                </tr>
              </thead>
              <tbody>
                {VARIABLES.map(([name, value]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </FormDialog>
  );
};
