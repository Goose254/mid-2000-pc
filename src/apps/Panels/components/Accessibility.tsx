import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { InputSettings, useInputStore } from '@/common/stores/inputStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { CaretBlink } from './CaretBlink';

type Switch = { [Key in keyof InputSettings]: InputSettings[Key] extends boolean ? Key : never }[keyof InputSettings];

type ShortcutFeature = 'stickyKeys' | 'filterKeys' | 'toggleKeys';

const KEYBOARD: ShortcutFeature[] = ['stickyKeys', 'filterKeys', 'toggleKeys'];
const RESET_MINUTES = [5, 10, 15, 20, 25, 30];
const isShortcutFeature = (name: Switch): name is ShortcutFeature => (KEYBOARD as Switch[]).includes(name);

/** « Options d'accessibilité » (`access.cpl`). */
export const AccessibilityMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'access' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useInputStore);
  const [shortcutOf, setShortcutOf] = useState<ShortcutFeature | null>(null);
  const [hasShortcut, setHasShortcut] = useState(true);

  const option = (name: Switch) => (
    <fieldset key={name}>
      <legend>{t(`${name}.title`)}</legend>
      <p>{t(`${name}.note`)}</p>
      <div className={styles.row}>
        <Checkbox label={t(`${name}.use`)} checked={draft[name]} onChange={({ target }) => edit({ [name]: target.checked })} />
        {isShortcutFeature(name) && (
          <Button
            onClick={() => {
              setHasShortcut(draft[`${name}Shortcut`]);
              setShortcutOf(name);
            }}
          >
            {t('settings')}
          </Button>
        )}
      </div>
    </fieldset>
  );

  return (
    <>
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('keyboard'),
          content: (
            <div className={`${styles.panel} ${styles.access}`}>
              {KEYBOARD.map(option)}
              <Checkbox label={t('extraHelp')} disabled />
            </div>
          ),
        },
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
        {
          label: t('general'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('reset.title')}</legend>
                <div className={styles.row}>
                  <Checkbox
                    label={t('reset.use')}
                    checked={draft.resetMinutes > 0}
                    onChange={({ target }) => edit({ resetMinutes: target.checked ? RESET_MINUTES[0] : 0 })}
                  />
                </div>
                <label className={styles.resetDelay}>
                  <Select
                    aria-label={t('reset.use')}
                    disabled={draft.resetMinutes === 0}
                    value={draft.resetMinutes || RESET_MINUTES[0]}
                    onChange={({ target }) => edit({ resetMinutes: Number(target.value) })}
                  >
                    {RESET_MINUTES.map((minutes) => (
                      <option key={minutes}>{minutes}</option>
                    ))}
                  </Select>
                  {t('reset.minutes')}
                </label>
              </fieldset>
              <fieldset>
                <legend>{t('notification.title')}</legend>
                <Checkbox label={t('notification.warn')} checked={draft.warnsOnShortcut} onChange={({ target }) => edit({ warnsOnShortcut: target.checked })} />
                <Checkbox label={t('notification.sound')} checked={draft.soundsOnShortcut} onChange={({ target }) => edit({ soundsOnShortcut: target.checked })} />
              </fieldset>
              <fieldset>
                <legend>{t('serialKey.title')}</legend>
                <p>{t('serialKey.note')}</p>
                <div className={styles.row}>
                  <Checkbox label={t('serialKey.use')} disabled />
                  <Button disabled>{t('settings')}</Button>
                </div>
              </fieldset>
            </div>
          ),
        },
      ]}
    />
      {shortcutOf && (
        <FormDialog
          windowId={windowId}
          title={t('settingsFor', { feature: t(`${shortcutOf}.title`) })}
          buttonsBelow
          onSubmit={() => edit({ [`${shortcutOf}Shortcut`]: hasShortcut })}
          onClose={() => setShortcutOf(null)}
        >
          <div className={styles.shortcut}>
            <fieldset>
              <legend>{t('shortcut')}</legend>
              <p>{t(`${shortcutOf}.shortcut`)}</p>
              <Checkbox label={t('useShortcut')} checked={hasShortcut} onChange={({ target }) => setHasShortcut(target.checked)} />
            </fieldset>
          </div>
        </FormDialog>
      )}
    </>
  );
};
