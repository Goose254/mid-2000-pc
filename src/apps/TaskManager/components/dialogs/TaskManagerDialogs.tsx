import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import {
  NETWORK_COLUMNS,
  NetworkColumn,
  PROCESS_COLUMNS,
  ProcessColumn,
  USER_COLUMNS,
  UserColumn,
  useTaskManagerStore,
} from '../../stores/taskManagerStore';

interface BaseDialogProps {
  windowId: string;
  onClose: () => void;
}

interface ColumnsDialogProps<Column extends string> extends BaseDialogProps {
  size: [width: number, height: number];
  ok: [x: number, y: number];
  cancel: [x: number, y: number];
  intro: string;
  /** Colonne toujours affichée, cochée et grisée. */
  fixed: string;
  /** Les cases, colonne par colonne de la boîte : abscisse, largeur, contenu. */
  groups: [x: number, width: number, columns: readonly Column[]][];
  /** Ordre d'affichage dans la liste. */
  order: readonly Column[];
  label: (column: Column) => string;
  initial: Column[];
  onApply: (columns: Column[]) => void;
}

/** « Sélection de colonnes » : la même boîte pour trois onglets, aux positions du CD. */
const ColumnsDialog = <Column extends string>({
  windowId,
  onClose,
  size,
  ok,
  cancel,
  intro,
  fixed,
  groups,
  order,
  label,
  initial,
  onApply,
}: ColumnsDialogProps<Column>): React.ReactElement => {
  const { t } = useTranslation('TaskManager');
  const [selected, setSelected] = useState(initial);
  const toggle = (column: Column) => setSelected((current) => order.filter((other) => current.includes(other) !== (other === column)));

  return (
    <PageDialog
      windowId={windowId}
      title={t('columns.title')}
      size={size}
      ok={ok}
      cancel={cancel}
      onSubmit={() => onApply(selected)}
      onClose={onClose}
    >
      <At box={[10, 6, 312, 31]}>{intro}</At>
      <At box={[10, 42, 180, 16]}>
        <Checkbox label={fixed} checked disabled />
      </At>
      {groups.map(([x, width, columns], group) =>
        columns.map((column, row) => (
          <At key={column} box={[x, 42 + (row + (group === 0 ? 1 : 0)) * 17.95, width, 16]}>
            <Checkbox label={label(column)} checked={selected.includes(column)} onChange={() => toggle(column)} />
          </At>
        ))
      )}
    </PageDialog>
  );
};

const PROCESS_LEFT: ProcessColumn[] = [
  'pid', 'cpu', 'cpuTime', 'memoryKo', 'memoryDeltaKo', 'peakMemoryKo', 'pageFaults', 'userObjects', 'ioReads', 'ioReadBytes', 'sessionId', 'userName',
];
const PROCESS_RIGHT: ProcessColumn[] = [
  'pageFaultsDelta', 'virtualMemoryKo', 'pagedPoolKo', 'nonPagedPoolKo', 'priority', 'handles', 'threads', 'gdiObjects', 'ioWrites', 'ioWriteBytes', 'ioOther', 'ioOtherBytes',
];

export const SelectColumnsDialog: React.FC<BaseDialogProps> = (props) => {
  const { t } = useTranslation('TaskManager');
  const { columns, setColumns } = useTaskManagerStore.getState();
  return (
    <ColumnsDialog
      {...props}
      size={[358, 323]}
      ok={[166, 286]}
      cancel={[249, 286]}
      intro={t('columns.intro')}
      fixed={t('columns.name.imageName')}
      groups={[
        [10, 186, PROCESS_LEFT],
        [198, 158, PROCESS_RIGHT],
      ]}
      order={PROCESS_COLUMNS}
      label={(column) => t(`columns.name.${column}`)}
      initial={columns}
      onApply={setColumns}
    />
  );
};

export const NetworkColumnsDialog: React.FC<BaseDialogProps> = (props) => {
  const { t } = useTranslation('TaskManager');
  const { networkColumns, setNetworkColumns } = useTaskManagerStore.getState();
  return (
    <ColumnsDialog<NetworkColumn>
      {...props}
      size={[320, 323]}
      ok={[124, 286]}
      cancel={[206, 286]}
      intro={t('columns.introNetwork')}
      fixed={t('network.name.adapter')}
      groups={[[10, 230, NETWORK_COLUMNS]]}
      order={NETWORK_COLUMNS}
      label={(column) => t(`network.name.${column}`)}
      initial={networkColumns}
      onApply={setNetworkColumns}
    />
  );
};

export const UserColumnsDialog: React.FC<BaseDialogProps> = (props) => {
  const { t } = useTranslation('TaskManager');
  const { userColumns, setUserColumns } = useTaskManagerStore.getState();
  return (
    <ColumnsDialog<UserColumn>
      {...props}
      size={[300, 150]}
      ok={[134, 115]}
      cancel={[214, 115]}
      intro={t('columns.introUsers')}
      fixed={t('users.name.user')}
      groups={[
        [10, 140, ['id', 'status']],
        [159, 130, ['client', 'session']],
      ]}
      order={USER_COLUMNS}
      label={(column) => t(`users.name.${column}`)}
      initial={userColumns}
      onApply={setUserColumns}
    />
  );
};

/**
 * « Affinité du processeur ». La machine simulée n'a qu'un processeur : la case
 * est montrée comme sous Windows, mais ne peut pas être décochée.
 */
export const AffinityDialog: React.FC<BaseDialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('TaskManager');
  return (
    <PageDialog windowId={windowId} title={t('affinity.title')} size={[348, 255]} ok={[182, 224]} cancel={[262, 224]} onSubmit={() => {}} onClose={onClose}>
      <At box={[10, 10, 327, 31]}>{t('affinity.intro')}</At>
      {Array.from({ length: 32 }, (_, cpu) => (
        <At key={cpu} box={[20 + Math.floor(cpu / 8) * 78, 57 + (cpu % 8) * 19.5, 62, 16]}>
          <Checkbox label={t('affinity.cpu', { number: cpu })} checked={cpu === 0} disabled />
        </At>
      ))}
    </PageDialog>
  );
};

/** « Envoyer un message » : il s'affiche dans la session visée, donc ici même. */
export const MessageDialog: React.FC<BaseDialogProps & { onSend: (subject: string, body: string) => void }> = ({ windowId, onClose, onSend }) => {
  const { t } = useTranslation('TaskManager');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  return (
    <PageDialog
      windowId={windowId}
      title={t('users.message.title')}
      size={[321, 188]}
      ok={[154, 154]}
      cancel={[236, 154]}
      isValid={body.trim() !== ''}
      onSubmit={() => onSend(subject, body)}
      onClose={onClose}
    >
      <At box={[10, 11, 300, 13]}>{t('users.message.subject')}</At>
      <At box={[10, 28, 300, 41]}>
        <textarea autoFocus aria-label={t('users.message.subject')} value={subject} onChange={({ target }) => setSubject(target.value)} />
      </At>
      <At box={[10, 81, 300, 13]}>{t('users.message.body')}</At>
      <At box={[10, 98, 300, 41]}>
        <textarea aria-label={t('users.message.body')} value={body} onChange={({ target }) => setBody(target.value)} />
      </At>
    </PageDialog>
  );
};
