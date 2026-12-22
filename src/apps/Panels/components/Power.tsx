import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { POWER_SCHEMES, PowerScheme, usePowerStore } from '@/common/stores/powerStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import PowerIcon from '@/assets/icons/power.svg';

const MINUTES = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60, 120, 180, 240, 300, 0];

/** « Propriétés de Options d'alimentation » (`powercfg.cpl`). */
export const PowerMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'power' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(usePowerStore);
  const delayText = (minutes: number) => {
    if (minutes === 0) return t('never');
    return minutes < 60 ? t('minutes', { count: minutes }) : t('hours', { count: minutes / 60 });
  };

  return (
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
                  aria-label={t('scheme')}
                  value={draft.scheme}
                  onChange={({ target }) => edit({ scheme: target.value as PowerScheme, ...POWER_SCHEMES[target.value as PowerScheme] })}
                >
                  {(Object.keys(POWER_SCHEMES) as PowerScheme[]).map((scheme) => (
                    <option key={scheme} value={scheme}>
                      {t(`name.${scheme}`)}
                    </option>
                  ))}
                </Select>
              </fieldset>
              <fieldset>
                <legend>{t('settings', { scheme: t(`name.${draft.scheme}`) })}</legend>
                {(['monitorOff', 'disksOff', 'standby'] as const).map((key) => (
                  <label key={key} className={styles.row}>
                    {t(key)}
                    <Select value={draft[key]} onChange={({ target }) => edit({ [key]: Number(target.value) })}>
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
      ]}
    />
  );
};
