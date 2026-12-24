import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Taskbar.module.scss';

import { useSoundStore } from '@/common/sound/soundStore';
import { showClient, StartMenuClient, useStartMenuItemsStore } from '@/common/stores/startMenuItemsStore';
import { TaskbarSettings, useTaskbarSettingsStore } from '@/common/stores/taskbarSettingsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';

const CLIENTS: StartMenuClient[] = ['internet', 'mail'];
const APPEARANCE: (keyof TaskbarSettings)[] = ['locked', 'autoHide', 'groupSimilar', 'showQuickLaunch'];

/** « Propriétés de la Barre des tâches et du menu Démarrer ». */
export const TaskbarProperties: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'taskbar' });
  const { t: tMenu } = useTranslation('common', { keyPrefix: 'startMenu' });
  const { settings, change } = useTaskbarSettingsStore();
  const menuItems = useStartMenuItemsStore();
  const [clients, setClients] = useState(() => CLIENTS.filter((id) => menuItems.settings.pinned.includes(id)));
  const hasNewClients = CLIENTS.some((id) => clients.includes(id) !== menuItems.settings.pinned.includes(id));
  const sound = useSoundStore();
  const [draft, setDraft] = useState(settings);
  const [showVolume, setShowVolume] = useState(sound.settings.showTrayIcon);
  const hasChanges =
    hasNewClients ||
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
        if (hasNewClients) CLIENTS.forEach((id) => showClient(id, clients.includes(id)));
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
        {
          label: tMenu('title'),
          content: (
            <fieldset className={styles.options}>
              <legend>{tMenu('options.show')}</legend>
              {CLIENTS.map((id) => (
                <Checkbox
                  key={id}
                  label={tMenu(`options.${id}`)}
                  checked={clients.includes(id)}
                  onChange={({ target }) => setClients((current) => (target.checked ? [...current, id] : current.filter((other) => other !== id)))}
                />
              ))}
            </fieldset>
          ),
        },
      ]}
    />
  );
};
