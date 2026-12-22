import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useInputStore } from '@/common/stores/inputStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { POINTER_NAMES, POINTER_SCHEMES, pointerImage, PointerScheme } from '@/styles/cursors';
import FolderIcon from '@/assets/icons/folder-closed.svg';
import FolderOpenIcon from '@/assets/icons/folder-open.svg';
import MouseImage from '@/assets/pictures/mouse-buttons.svg';
import MouseIcon from '@/assets/icons/mouse.svg';
import { HardwareTab } from './HardwareTab';

const SLOWEST_MS = 900;
const FASTEST_MS = 200;
const TRAILS = { min: 2, max: 12 };

/** Image d'un pointeur de Windows : le navigateur sait afficher les `.cur`. */
const windowsPointers = import.meta.glob<string>('/src/assets/cursors/*.cur', { eager: true, query: '?url', import: 'default' });
const imageOf = (scheme: PointerScheme, name: string) => pointerImage(scheme, name) ?? windowsPointers[`/src/assets/cursors/${name}.cur`];

/** « Propriétés de Souris » (`main.cpl`). */
export const MouseMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'mouse' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useInputStore);
  const [isOpen, setIsOpen] = useState(false);
  const [pointer, setPointer] = useState(POINTER_NAMES[0]);
  const [lastClick, setLastClick] = useState(0);
  const [setsClickLock, setSetsClickLock] = useState(false);
  const [clickLockMs, setClickLockMs] = useState(draft.clickLockMs);

  // Le dossier s'essaie avec la vitesse affichée, pas encore appliquée.
  const testClick = (event: React.MouseEvent) => {
    if (event.timeStamp - lastClick <= draft.doubleClickMs) {
      setIsOpen(!isOpen);
      setLastClick(0);
    } else setLastClick(event.timeStamp);
  };

  return (
    <>
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('buttons'),
          content: (
            <div className={styles.panel}>
              <fieldset className={styles.buttons} title={t('swapNote')}>
                <legend>{t('configuration')}</legend>
                <div>
                  <Checkbox label={t('swap')} disabled />
                  <p>{t('swapHow')}</p>
                </div>
                <img src={MouseImage} alt="" />
              </fieldset>
              <fieldset>
                <legend>{t('doubleClick')}</legend>
                <div className={styles.row}>
                  <div className={styles.field}>
                    <p>{t('doubleClickNote')}</p>
                    <div className={styles.slider}>
                      <span>{t('speed')}</span>
                      <span>{t('slow')}</span>
                      <input
                        type="range"
                        data-ticks=""
                        min={FASTEST_MS}
                        max={SLOWEST_MS}
                        step={50}
                        aria-label={t('doubleClick')}
                        value={FASTEST_MS + SLOWEST_MS - draft.doubleClickMs}
                        onChange={({ target }) => edit({ doubleClickMs: FASTEST_MS + SLOWEST_MS - Number(target.value) })}
                      />
                      <span>{t('fast')}</span>
                    </div>
                  </div>
                  <button type="button" className={styles.testFolder} aria-label={t('test')} aria-pressed={isOpen} onClick={testClick}>
                    <img src={isOpen ? FolderOpenIcon : FolderIcon} alt="" />
                  </button>
                </div>
              </fieldset>
              <fieldset>
                <legend>{t('clickLock')}</legend>
                <div className={styles.row}>
                  <Checkbox label={t('clickLockOn')} checked={draft.clickLock} onChange={({ target }) => edit({ clickLock: target.checked })} />
                  <Button disabled={!draft.clickLock} onClick={() => setSetsClickLock(true)}>
                    {t('settings')}
                  </Button>
                </div>
                <p>{t('clickLockNote')}</p>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('pointers'),
          content: (
            <div className={styles.panel}>
              <label className={styles.field}>
                {t('scheme')}
                <Select value={draft.pointerScheme} onChange={({ target }) => edit({ pointerScheme: target.value as PointerScheme })}>
                  {POINTER_SCHEMES.map((scheme) => (
                    <option key={scheme} value={scheme}>
                      {t(`schemes.${scheme}`)}
                    </option>
                  ))}
                </Select>
              </label>
              <div>{t('customize')}</div>
              <div className={styles.list} role="listbox" aria-label={t('customize')} style={{ height: 206 }}>
                {POINTER_NAMES.map((name) => (
                  <button key={name} type="button" role="option" aria-selected={name === pointer} onClick={() => setPointer(name)}>
                    {t(`pointer.${name}`)}
                    <img src={imageOf(draft.pointerScheme, name)} alt="" />
                  </button>
                ))}
              </div>
            </div>
          ),
        },
        {
          label: t('options'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('visibility')}</legend>
                <Checkbox
                  label={t('trails')}
                  checked={draft.pointerTrails > 0}
                  onChange={({ target }) => edit({ pointerTrails: target.checked ? 7 : 0 })}
                />
                <div className={`${styles.slider} ${styles.indent}`} style={{ width: 'calc(100% - 40px)' }}>
                  <span>{t('short')}</span>
                  <input
                    type="range"
                    {...TRAILS}
                    aria-label={t('trails')}
                    disabled={draft.pointerTrails === 0}
                    value={draft.pointerTrails || 7}
                    onChange={({ target }) => edit({ pointerTrails: Number(target.value) })}
                  />
                  <span>{t('long')}</span>
                </div>
                <Checkbox label={t('hide')} checked={draft.hideWhileTyping} onChange={({ target }) => edit({ hideWhileTyping: target.checked })} />
                <Checkbox label={t('locate')} checked={draft.showLocation} onChange={({ target }) => edit({ showLocation: target.checked })} />
              </fieldset>
            </div>
          ),
        },
        {
          label: t('wheel'),
          content: (
            <div className={styles.panel}>
              <fieldset>
                <legend>{t('scrolling')}</legend>
                <p>{t('scrollNote')}</p>
                <label className={styles.row} style={{ justifyContent: 'flex-start' }}>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    aria-label={t('scrollNote')}
                    value={draft.wheelLines}
                    onChange={({ target }) => edit({ wheelLines: Math.min(20, Math.max(1, Number(target.value) || 1)) })}
                  />
                  {t('lines')}
                </label>
              </fieldset>
            </div>
          ),
        },
        { label: t('hardware'), content: <HardwareTab icon={MouseIcon} device={t('device')} kind={t('deviceKind')} /> },
      ]}
    />
      {setsClickLock && (
        <FormDialog windowId={windowId} title={t('clickLockSettings')} onSubmit={() => edit({ clickLockMs })} onClose={() => setSetsClickLock(false)}>
          <div className={styles.clickLock}>
            <p>{t('clickLockDelay')}</p>
            <div className={styles.slider}>
              <span>{t('short')}</span>
              <input
                type="range"
                data-ticks=""
                min={200}
                max={2200}
                step={200}
                aria-label={t('clickLockSettings')}
                value={clickLockMs}
                onChange={({ target }) => setClickLockMs(Number(target.value))}
              />
              <span>{t('long')}</span>
            </div>
          </div>
        </FormDialog>
      )}
    </>
  );
};
