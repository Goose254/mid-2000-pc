import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './RunDialog.module.scss';

import { useRunDialogStore } from '@/common/stores/runDialogStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import RunDialogIcon from '@/assets/windows-icons/shell32.dll_14_160-8.png';
import { runCommand } from './runCommand';

interface RunDialogProps {
  windowId: string;
}

/** « Exécuter » : lance un programme, ou ouvre un dossier, un document ou une adresse. */
export const RunDialog: React.FC<RunDialogProps> = ({ windowId }) => {
  const { t } = useTranslation('common', { keyPrefix: 'run' });
  const { t: tCommon } = useTranslation();
  const { history, addHistoryEntry } = useRunDialogStore();
  // La dernière commande est proposée, prête à être remplacée.
  const [command, setCommand] = useState(history[0] ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isBrowsing, setIsBrowsing] = useState(false);

  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const run = () => {
    const typed = command.trim();
    if (typed === '') return;
    const result = runCommand(typed);
    if (result === 'opened') {
      addHistoryEntry(typed);
      close();
    } else {
      setError(result === 'missing' ? t('notFound', { name: typed }) : tCommon('files.noProgram', { name: typed }));
    }
  };

  return (
    <div className={styles.runDialog}>
      <div className={styles.intro}>
        <img src={RunDialogIcon} alt="" />
        <p>{t('description')}</p>
      </div>

      <label className={styles.openRow}>
        <span>{t('open')}</span>
        <Input
          value={command}
          autoFocus
          wrapperClassName={styles.commandInput}
          hasDropdown
          dropdownOptions={history}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setCommand(event.target.value)}
          onDropdownValueSelect={setCommand}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') return;
            // Traitée ici : la boîte d'erreur qui s'ouvre ne doit pas la recevoir.
            event.preventDefault();
            if (event.key === 'Enter') run();
            else close();
          }}
        />
      </label>

      <div className={styles.actions}>
        <Button disabled={command.trim() === ''} onClick={run}>
          {tCommon('dialog.ok')}
        </Button>
        <Button onClick={close}>{tCommon('dialog.cancel')}</Button>
        <Button onClick={() => setIsBrowsing(true)}>{t('browse')}</Button>
      </div>

      {isBrowsing && (
        <FileDialog
          windowId={windowId}
          mode="open"
          filters={[{ label: t('programs'), extensions: ['exe', 'com', 'bat', 'cmd', 'cpl'] }, { label: t('allFiles') }]}
          onSelect={(path) => {
            setCommand(path.includes(' ') ? `"${path}"` : path);
            setIsBrowsing(false);
          }}
          onClose={() => setIsBrowsing(false)}
        />
      )}
      {error && (
        <MessageBox
          windowId={windowId}
          title={command.trim()}
          icon="error"
          message={error}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setError(null)}
        />
      )}
    </div>
  );
};
