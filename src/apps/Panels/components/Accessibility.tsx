import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { InputSettings, useInputStore } from '@/common/stores/inputStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { CaretBlink } from './CaretBlink';

type Switch = { [Key in keyof InputSettings]: InputSettings[Key] extends boolean ? Key : never }[keyof InputSettings];

const KEYBOARD: Switch[] = ['stickyKeys', 'filterKeys', 'toggleKeys'];

/** « Options d'accessibilité » (`access.cpl`). */
export const AccessibilityMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'access' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useInputStore);
  const option = (name: Switch) => (
    <fieldset key={name}>
      <legend>{t(`${name}.title`)}</legend>
      <p>{t(`${name}.note`)}</p>
      <Checkbox label={t(`${name}.use`)} checked={draft[name]} onChange={({ target }) => edit({ [name]: target.checked })} />
      {name === 'stickyKeys' && (
        <Checkbox label={t('shortcut')} checked={draft.stickyKeysShortcut} onChange={({ target }) => edit({ stickyKeysShortcut: target.checked })} />
      )}
    </fieldset>
  );

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        { label: t('keyboard'), content: <div className={styles.panel}>{KEYBOARD.map(option)}</div> },
        { label: t('sound'), content: <div className={styles.panel}>{option('soundSentry')}</div> },
        {
          label: t('display'),
          content: (
            <div className={styles.panel}>
              {option('highContrast')}
              <fieldset>
                <legend>{t('caret')}</legend>
                <p>{t('caretNote')}</p>
                <CaretBlink value={draft.caretBlinkMs} onChange={(caretBlinkMs) => edit({ caretBlinkMs })} />
              </fieldset>
            </div>
          ),
        },
        { label: t('mouse'), content: <div className={styles.panel}>{option('showLocation')}</div> },
      ]}
    />
  );
};
