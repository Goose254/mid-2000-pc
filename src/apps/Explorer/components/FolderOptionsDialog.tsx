import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './dialogs.module.scss';

import { DEFAULT_FOLDER_OPTIONS, FolderOptions, useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

type OptionKey = keyof FolderOptions;

/** Onglet Général : trois choix entre deux réponses (`when` : valeur de l'option). */
const GENERAL: { group: string; option: OptionKey; choices: { label: string; when: boolean }[] }[] = [
  { group: 'tasks', option: 'commonTasks', choices: [{ label: 'tasksOn', when: true }, { label: 'tasksOff', when: false }] },
  { group: 'browse', option: 'ownWindow', choices: [{ label: 'browseSame', when: false }, { label: 'browseOwn', when: true }] },
  { group: 'click', option: 'singleClick', choices: [{ label: 'clickSingle', when: true }, { label: 'clickDouble', when: false }] },
];

const VIEW: OptionKey[] = ['pathInAddressBar', 'pathInTitleBar', 'showHidden', 'hideExtensions'];

/** « Options des dossiers » : réglages communs à toutes les fenêtres. */
export const FolderOptionsDialog: React.FC<{ windowId?: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'folderOptions' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { options, setOptions } = useFolderOptionsStore();
  const [draft, setDraft] = useState(options);
  const hasChanges = (Object.keys(draft) as OptionKey[]).some((key) => draft[key] !== options[key]);

  const change = (option: OptionKey, value: boolean) => setDraft((current) => ({ ...current, [option]: value }));
  const restore = (keys: OptionKey[]) =>
    setDraft((current) => ({ ...current, ...Object.fromEntries(keys.map((key) => [key, DEFAULT_FOLDER_OPTIONS[key]])) }));
  const accept = () => {
    setOptions(draft);
    onClose();
  };

  return (
    <Dialog windowId={windowId} title={t('title')} onClose={onClose} onEnter={accept}>
      <div className={styles.sheet}>
        <Tabs>
          <TabList>
            <Tab>{t('general')}</Tab>
            <Tab>{t('view')}</Tab>
          </TabList>
          <TabPanel>
            <div className={styles.panel}>
              {GENERAL.map(({ group, option, choices }) => (
                <fieldset key={group} className={styles.group}>
                  <legend>{t(group)}</legend>
                  {choices.map(({ label, when }) => (
                    <Radio
                      key={label}
                      name={group}
                      label={t(label)}
                      checked={draft[option] === when}
                      onChange={() => change(option, when)}
                    />
                  ))}
                </fieldset>
              ))}
              <Button onClick={() => restore(GENERAL.map(({ option }) => option))}>{t('restore')}</Button>
            </div>
          </TabPanel>
          <TabPanel>
            <div className={styles.panel}>
              <div>{t('advanced')}</div>
              <div className={styles.optionList}>
                {VIEW.map((option) => (
                  <Checkbox
                    key={option}
                    label={t(option)}
                    checked={draft[option]}
                    onChange={(event) => change(option, event.target.checked)}
                  />
                ))}
              </div>
              <Button onClick={() => restore(VIEW)}>{t('restore')}</Button>
            </div>
          </TabPanel>
        </Tabs>
        <div className={styles.buttons}>
          <Button data-autofocus="" onClick={accept}>
            {tDialog('ok')}
          </Button>
          <Button onClick={onClose}>{tDialog('cancel')}</Button>
          <Button disabled={!hasChanges} onClick={() => setOptions(draft)}>
            {tDialog('apply')}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
