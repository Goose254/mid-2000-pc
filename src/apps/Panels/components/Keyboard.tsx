import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useInputStore } from '@/common/stores/inputStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Input } from '@/components/atoms/Input/Input';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import KeyboardIcon from '@/assets/icons/keyboard.svg';
import { CaretBlink } from './CaretBlink';
import { HardwareTab } from './HardwareTab';

const DELAYS = [250, 500, 750, 1000];
const RATES = { slowest: 400, fastest: 33 };

/** « Propriétés de Clavier ». */
export const KeyboardMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'keyboard' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useInputStore);

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('speed'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('repetition')}</legend>
                <div>{t('delay')}</div>
                <div className={styles.slider}>
                  <span>{t('long')}</span>
                  <input
                    type="range"
                    min={0}
                    max={DELAYS.length - 1}
                    aria-label={t('delay')}
                    value={DELAYS.length - 1 - DELAYS.indexOf(draft.repeatDelay)}
                    onChange={({ target }) => edit({ repeatDelay: DELAYS[DELAYS.length - 1 - Number(target.value)] })}
                  />
                  <span>{t('short')}</span>
                </div>
                <div>{t('rate')}</div>
                <div className={styles.slider}>
                  <span>{t('slow')}</span>
                  <input
                    type="range"
                    min={RATES.fastest}
                    max={RATES.slowest}
                    aria-label={t('rate')}
                    value={RATES.slowest + RATES.fastest - draft.repeatInterval}
                    onChange={({ target }) => edit({ repeatInterval: RATES.slowest + RATES.fastest - Number(target.value) })}
                  />
                  <span>{t('fast')}</span>
                </div>
                <label className={styles.field}>
                  {t('test')}
                  <Input />
                </label>
              </fieldset>
              <fieldset>
                <legend>{t('caret')}</legend>
                <CaretBlink value={draft.caretBlinkMs} onChange={(caretBlinkMs) => edit({ caretBlinkMs })} />
              </fieldset>
            </div>
          ),
        },
        { label: t('hardware'), content: <HardwareTab icon={KeyboardIcon} device={t('device')} kind={t('deviceKind')} /> },
      ]}
    />
  );
};
