import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './display.module.scss';

import { OptionalDesktopIcon, useDisplayStore } from '@/common/stores/displayStore';
import { getDesktopShortcuts } from '@/apps/registry';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { IconLabel } from '@/components/atoms/IconLabel/IconLabel';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';

/** Dans l'ordre de Windows, colonne par colonne. */
const ICONS: OptionalDesktopIcon[] = ['my-documents', 'my-computer', 'network-places', 'internet-explorer'];
const SHOWN = ['my-computer', 'my-documents', 'network-places', 'recycle-bin'];

/** « Éléments du Bureau » : les icônes de Windows à montrer. */
export const CustomizeDesktopDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'customize' });
  const { t: tCommon } = useTranslation();
  const { settings, change } = useDisplayStore();
  const [icons, setIcons] = useState(settings.desktopIcons);
  const shortcuts = getDesktopShortcuts();
  const nameOf = (id: string) => tCommon(shortcuts.find((shortcut) => shortcut.id === id)?.labelKey ?? '');

  return (
    <FormDialog windowId={windowId} title={t('title')} buttonsBelow onSubmit={() => change({ desktopIcons: icons })} onClose={onClose}>
      <div className={styles.customizeDialog}>
        <fieldset>
          <legend>{t('icons')}</legend>
          <div className={styles.iconChoices}>
            {ICONS.map((id) => (
              <Checkbox
                key={id}
                label={nameOf(id)}
                checked={icons.includes(id)}
                onChange={({ target }) => setIcons(target.checked ? [...icons, id] : icons.filter((other) => other !== id))}
              />
            ))}
          </div>
        </fieldset>
        <div className={styles.iconPreview}>
          {SHOWN.map((id) => (
            <figure key={id}>
              <img src={shortcuts.find((shortcut) => shortcut.id === id)?.icon} alt="" />
              <IconLabel width={76}>{nameOf(id)}</IconLabel>
            </figure>
          ))}
        </div>
      </div>
    </FormDialog>
  );
};
