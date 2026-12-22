import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { POWER_SCHEMES, PowerDelays, usePowerStore } from '@/common/stores/powerStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import PowerIcon from '@/assets/icons/power.svg';

const MINUTES = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60, 120, 180, 240, 300, 0];

/** « Propriétés de Options d'alimentation » (`powercfg.cpl`). */
export const PowerMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'power' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(usePowerStore);
  const [isSaving, setIsSaving] = useState(false);
  const [newName, setNewName] = useState('');
  const delayText = (minutes: number) => {
    if (minutes === 0) return t('never');
    return minutes < 60 ? t('minutes', { count: minutes }) : t('hours', { count: minutes / 60 });
  };

  const nameOf = (scheme: string) => (scheme in POWER_SCHEMES ? t(`name.${scheme}`) : scheme);
  /** Un réglage modifie le mode sélectionné. */
  const changeDelay = (key: keyof PowerDelays, minutes: number) => {
    const { monitorOff, disksOff, standby }: PowerDelays = { ...draft, [key]: minutes } as PowerDelays;
    edit({ [key]: minutes, schemes: { ...draft.schemes, [draft.scheme]: { monitorOff, disksOff, standby } } });
  };
  const removeScheme = () => {
    const schemes = Object.fromEntries(Object.entries(draft.schemes).filter(([scheme]) => scheme !== draft.scheme));
    const [scheme] = Object.keys(schemes);
    edit({ schemes, scheme, ...schemes[scheme] });
  };
  const saveScheme = () => {
    const { monitorOff, disksOff, standby } = draft;
    const existing = Object.keys(draft.schemes).find((scheme) => nameOf(scheme) === newName.trim());
    const scheme = existing ?? newName.trim();
    edit({ scheme, schemes: { ...draft.schemes, [scheme]: { monitorOff, disksOff, standby } } });
  };

  return (
    <>
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('schemes'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={PowerIcon} alt="" />
                <p>{t('note')}</p>
              </div>
              <fieldset>
                <legend>{t('scheme')}</legend>
                <Select
                  className={styles.fullWidth}
                  aria-label={t('scheme')}
                  value={draft.scheme}
                  onChange={({ target }) => edit({ scheme: target.value, ...draft.schemes[target.value] })}
                >
                  {Object.keys(draft.schemes).map((scheme) => (
                    <option key={scheme} value={scheme}>
                      {nameOf(scheme)}
                    </option>
                  ))}
                </Select>
                <div className={styles.schemeButtons}>
                  <Button
                    onClick={() => {
                      setNewName(nameOf(draft.scheme));
                      setIsSaving(true);
                    }}
                  >
                    {t('saveAs')}
                  </Button>
                  <Button disabled={Object.keys(draft.schemes).length < 2} onClick={removeScheme}>
                    {t('delete')}
                  </Button>
                </div>
              </fieldset>
              <fieldset>
                <legend>{t('settings', { scheme: nameOf(draft.scheme) })}</legend>
                {(['monitorOff', 'disksOff', 'standby'] as const).map((key) => (
                  <label key={key} className={styles.delay}>
                    {t(key)}
                    <Select value={draft[key]} onChange={({ target }) => changeDelay(key, Number(target.value))}>
                      {MINUTES.map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {delayText(minutes)}
                        </option>
                      ))}
                    </Select>
                  </label>
                ))}
              </fieldset>
            </div>
          ),
        },
        {
          label: t('advanced'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={PowerIcon} alt="" />
                <p>{t('advancedNote')}</p>
              </div>
              <fieldset>
                <legend>{t('options')}</legend>
                <Checkbox label={t('trayIcon')} checked={draft.showTrayIcon} onChange={({ target }) => edit({ showTrayIcon: target.checked })} />
                <Checkbox label={t('askPassword')} checked={draft.askPassword} onChange={({ target }) => edit({ askPassword: target.checked })} />
              </fieldset>
            </div>
          ),
        },
        {
          label: t('hibernate'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={PowerIcon} alt="" />
                <p>{t('hibernateNote')}</p>
              </div>
              <fieldset>
                <legend>{t('hibernate')}</legend>
                <Checkbox label={t('hibernateOn')} checked={draft.hibernation} onChange={({ target }) => edit({ hibernation: target.checked })} />
              </fieldset>
              <p>{t('hibernateHow')}</p>
            </div>
          ),
        },
        {
          label: t('ups'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={PowerIcon} alt="" />
                <p>{t('upsNote')}</p>
              </div>
              <fieldset>
                <legend>{t('upsStatus')}</legend>
                <p>{t('upsStopped')}</p>
              </fieldset>
              <fieldset>
                <legend>{t('upsDetails')}</legend>
                <dl className={styles.facts}>
                  <dt>{t('upsMaker')}</dt>
                  <dd>{t('upsNone')}</dd>
                  <dt>{t('upsModel')}</dt>
                  <dd />
                </dl>
              </fieldset>
            </div>
          ),
        },
      ]}
    />
      {isSaving && (
        <FormDialog windowId={windowId} title={t('saveScheme')} isValid={newName.trim() !== ''} onSubmit={saveScheme} onClose={() => setIsSaving(false)}>
          <label className={styles.schemeName}>
            {t('saveThis')}
            <Input value={newName} maxLength={40} onChange={({ target }) => setNewName(target.value)} />
          </label>
        </FormDialog>
      )}
    </>
  );
};
