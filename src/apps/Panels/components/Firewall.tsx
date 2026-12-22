import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { FirewallProgram, useSecurityStore } from '@/common/stores/securityStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import FirewallIcon from '@/assets/icons/security.svg';
import OnIcon from '@/assets/icons/shield-green.svg';
import OffIcon from '@/assets/icons/shield-red.svg';

/** « Pare-feu Windows » (`firewall.cpl`). */
export const FirewallMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useSecurityStore);

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('general'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={FirewallIcon} alt="" />
                <p>{t('note')}</p>
              </div>
              <hr />
              <div className={styles.choice}>
                <img src={OnIcon} alt="" />
                <div>
                  <Radio name="firewall" label={<strong>{t('on')}</strong>} checked={draft.isFirewallOn} onChange={() => edit({ isFirewallOn: true })} />
                  <p>{t('onNote')}</p>
                  <Checkbox className={styles.indent} label={t('blockAll')} disabled={!draft.isFirewallOn} checked={draft.blocksAll} onChange={({ target }) => edit({ blocksAll: target.checked })} />
                  <p>{t('blockAllNote')}</p>
                </div>
              </div>
              <div className={styles.choice}>
                <img src={OffIcon} alt="" />
                <div>
                  <Radio name="firewall" label={<strong>{t('off')}</strong>} checked={!draft.isFirewallOn} onChange={() => edit({ isFirewallOn: false })} />
                  <p>{t('offNote')}</p>
                </div>
              </div>
            </div>
          ),
        },
        {
          label: t('exceptions'),
          content: (
            <div className={styles.panel}>
              <p>{t(draft.blocksAll ? 'exceptionsBlocked' : 'exceptionsNote')}</p>
              <div>{t('programs')}</div>
              <div className={`${styles.list} ${styles.checks}`}>
                {(Object.keys(draft.exceptions) as FirewallProgram[]).map((name) => (
                  <Checkbox
                    key={name}
                    label={t(`program.${name}`)}
                    checked={draft.exceptions[name]}
                    onChange={({ target }) => edit({ exceptions: { ...draft.exceptions, [name]: target.checked } })}
                  />
                ))}
              </div>
            </div>
          ),
        },
      ]}
    />
  );
};
