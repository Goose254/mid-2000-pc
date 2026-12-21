import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Taskbar.module.scss';

import { useSoundStore } from '@/common/sound/soundStore';
import { TaskbarSettings, useTaskbarSettingsStore } from '@/common/stores/taskbarSettingsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';

const APPEARANCE: (keyof TaskbarSettings)[] = ['locked', 'autoHide', 'groupSimilar', 'showQuickLaunch'];

/** « Propriétés de la Barre des tâches et du menu Démarrer ». */
export const TaskbarProperties: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'taskbar' });
  const { settings, change } = useTaskbarSettingsStore();
  const sound = useSoundStore();
  const [draft, setDraft] = useState(settings);
  const [showVolume, setShowVolume] = useState(sound.settings.showTrayIcon);
  const hasChanges =
    showVolume !== sound.settings.showTrayIcon ||
    (Object.keys(draft) as (keyof TaskbarSettings)[]).some((key) => draft[key] !== settings[key]);

  const option = (key: keyof TaskbarSettings) => (
    <Checkbox
      key={key}
      label={t(`option.${key}`)}
      checked={draft[key]}
      onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.checked }))}
    />
  );

  return (
    <SheetDialog
      title={t('propertiesTitle')}
      width={360}
      panelHeight={250}
      hasChanges={hasChanges}
      onApply={() => {
        change(draft);
        sound.change({ showTrayIcon: showVolume });
      }}
      onClose={onClose}
      tabs={[
        {
          label: t('tab'),
          content: (
            <>
              <fieldset className={styles.options}>
                <legend>{t('appearance')}</legend>
                {APPEARANCE.map(option)}
              </fieldset>
              <fieldset className={styles.options}>
                <legend>{t('notificationArea')}</legend>
                {option('showClock')}
                <Checkbox label={t('option.showVolume')} checked={showVolume} onChange={(event) => setShowVolume(event.target.checked)} />
              </fieldset>
            </>
          ),
        },
      ]}
    />
  );
};
