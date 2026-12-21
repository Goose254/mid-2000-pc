import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dialogs.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { PROCESS_COLUMNS, ProcessColumn, useTaskManagerStore } from '../../stores/taskManagerStore';

import taskmgrIcon from '@/assets/windows-icons/taskmgr-icon-32.png';

interface BaseDialogProps {
  windowId: string;
  onClose: () => void;
}

/** « OK » et, si `onCancel` est fourni, « Annuler ». */
const DialogButtons: React.FC<{ onOk: () => void; onCancel?: () => void }> = ({ onOk, onCancel }) => {
  const { t } = useTranslation();
  return (
    <div className={styles.buttonsRowEnd}>
      <Button className={styles.dialogButton} onClick={onOk}>
        {t('dialog.ok')}
      </Button>
      {onCancel && (
        <Button className={styles.dialogButton} onClick={onCancel}>
          {t('dialog.cancel')}
        </Button>
      )}
    </div>
  );
};

/** « À propos du Gestionnaire des tâches de Windows ». */
export const AboutDialog: React.FC<BaseDialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('TaskManager');
  return (
    <Dialog windowId={windowId} title={t('about.title')} onClose={onClose} onEnter={onClose}>
      <div className={styles.aboutContent}>
        <img src={taskmgrIcon} alt="" className={styles.aboutIcon} />
        <div className={styles.aboutText}>
          <span className={styles.aboutName}>{t('about.name')}</span>
          <span>{t('about.description')}</span>
          <span>{t('about.notice')}</span>
        </div>
      </div>
      <DialogButtons onOk={onClose} />
    </Dialog>
  );
};

/** « Sélectionner les colonnes... » de l'onglet Processus. */
export const SelectColumnsDialog: React.FC<BaseDialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('TaskManager');
  const [selected, setSelected] = useState<ProcessColumn[]>(() => useTaskManagerStore.getState().columns);

  const toggle = (column: ProcessColumn) =>
    setSelected((current) =>
      PROCESS_COLUMNS.filter((other) => current.includes(other) !== (other === column))
    );

  const apply = () => {
    useTaskManagerStore.getState().setColumns(selected);
    onClose();
  };

  return (
    <Dialog windowId={windowId} title={t('columns.title')} onClose={onClose} onEnter={apply}>
      <p className={styles.columnsIntro}>{t('columns.intro')}</p>
      <div className={styles.columnsList}>
        {PROCESS_COLUMNS.map((column) => (
          <div key={column} className={styles.checkRow}>
            <Checkbox
              label={t(`columns.name.${column}`)}
              checked={selected.includes(column)}
              onChange={() => toggle(column)}
            />
          </div>
        ))}
      </div>
      <DialogButtons onOk={apply} onCancel={onClose} />
    </Dialog>
  );
};

/**
 * « Relation du processeur ». La machine simulée n'a qu'un processeur : la case
 * est montrée comme sous Windows, mais ne peut pas être décochée.
 */
export const AffinityDialog: React.FC<BaseDialogProps & { processName: string }> = ({
  windowId,
  onClose,
  processName,
}) => {
  const { t } = useTranslation('TaskManager');
  return (
    <Dialog windowId={windowId} title={t('affinity.title')} onClose={onClose} onEnter={onClose}>
      <p className={styles.affinityIntro}>{t('affinity.intro', { name: processName })}</p>
      <div className={styles.affinityList}>
        <div className={styles.checkRow}>
          <Checkbox label={t('affinity.cpu', { number: 0 })} checked disabled />
        </div>
        <div className={styles.checkRow}>
          <Checkbox label={t('affinity.cpu', { number: 1 })} checked={false} disabled />
        </div>
      </div>
      <DialogButtons onOk={onClose} onCancel={onClose} />
    </Dialog>
  );
};
