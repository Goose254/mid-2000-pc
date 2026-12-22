import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { UpdateMode, useSecurityStore } from '@/common/stores/securityStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Radio } from '@/components/atoms/Radio/Radio';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import UpdateIcon from '@/assets/windows-icons/shell32.dll_14_47-8.png';
import OnIcon from '@/assets/icons/shield-green.svg';
import NoticeIcon from '@/assets/icons/shield-yellow.svg';
import OffIcon from '@/assets/icons/shield-red.svg';

const MODES: { mode: UpdateMode; icon: string }[] = [
  { mode: 'automatic', icon: OnIcon },
  { mode: 'download', icon: NoticeIcon },
  { mode: 'notify', icon: NoticeIcon },
  { mode: 'off', icon: OffIcon },
];

/** « Mises à jour automatiques » (`wuaucpl.cpl`). */
export const UpdatesMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'updates' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useSecurityStore);
  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('tab'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={UpdateIcon} alt="" style={{ width: 16, height: 16 }} />
                <p>{t('note')}</p>
              </div>
              <hr />
              {MODES.map(({ mode, icon }) => (
                <div key={mode} className={styles.choice}>
                  <img src={icon} alt="" />
                  <div>
                    <Radio name="updates" label={<strong>{t(`${mode}.name`)}</strong>} checked={draft.updates === mode} onChange={() => edit({ updates: mode })} />
                    <p>{t(`${mode}.note`)}</p>
                  </div>
                </div>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
};
