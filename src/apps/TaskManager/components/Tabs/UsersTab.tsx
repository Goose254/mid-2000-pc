import React, { useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './tabs.module.scss';

import { useComputerStore } from '@/common/stores/computerStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser, UserAccount } from '@/common/stores/usersStore';
import { Button } from '@/components/atoms/Button/Button';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { UserColumn, useTaskManagerStore } from '../../stores/taskManagerStore';
import { MessageDialog } from '../dialogs/TaskManagerDialogs';
import { TabTable } from './TabTable';

interface UsersTabProps {
  taskManagerWindowId: string;
}

const columnHelper = createColumnHelper<UserAccount>();

/** Sessions ouvertes : seul le compte connecté en a une, sur la console. */
export const TaskManagerUsersTab: React.FC<UsersTabProps> = ({ taskManagerWindowId }) => {
  const { t, i18n } = useTranslation('TaskManager');
  const { t: tCommon } = useTranslation();
  const currentUser = useCurrentUser();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visibleColumns = useTaskManagerStore((state) => state.userColumns);
  const showsFullName = useTaskManagerStore((state) => state.options.fullAccountName);
  const computerName = useComputerStore((state) => state.name);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [question, setQuestion] = useState<'logOff' | 'disconnect' | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [message, setMessage] = useState<{ title: string; text: string } | null>(null);

  const sessions = useMemo(() => (currentUser ? [currentUser] : []), [currentUser]);

  const columns = useMemo(
    () => {
      const values: Record<UserColumn, [value: string, size: number]> = {
        id: ['0', 75],
        status: [t('users.active'), 60],
        client: ['', 95],
        session: [t('users.console'), 75],
      };
      return [
        columnHelper.display({
          id: 'name',
          header: t('users.user'),
          cell: ({ row }) => (showsFullName ? `${computerName}\\${row.original.name}` : row.original.name),
          size: 140,
        }),
        ...visibleColumns.map((column) =>
          columnHelper.display({ id: column, header: t(`users.${column}`), cell: () => values[column][0], size: values[column][1] })
        ),
      ];
    },
    [t, visibleColumns, showsFullName, computerName]
  );

  return (
    <div className={styles.tabContent}>
      <TabTable
        data={sessions}
        columns={columns}
        getRowId={(user) => user.id}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onRowContextMenu={(event, user) => {
          setSelectedId(user.id);
          setMenu({ x: event.clientX, y: event.clientY });
        }}
      />
      <div className={styles.buttons}>
        <Button disabled={selectedId === null} onClick={() => setQuestion('disconnect')}>
          {t('users.disconnect')}
        </Button>
        <Button disabled={selectedId === null} onClick={() => setQuestion('logOff')}>
          {t('users.logOff')}
        </Button>
        <Button disabled={selectedId === null} onClick={() => setIsWriting(true)}>
          {t('users.sendMessage')}
        </Button>
      </div>

      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <MenuItem label={t('users.menuMessage')} onClick={() => setIsWriting(true)} />
          <MenuSeparator />
          <MenuItem label={t('users.connect')} disabled />
          <MenuItem label={t('users.disconnect')} onClick={() => setQuestion('disconnect')} />
          <MenuItem label={t('users.logOff')} onClick={() => setQuestion('logOff')} />
          <MenuItem label={t('users.remoteControl')} disabled />
        </ContextMenu>
      )}
      {question && (
        <MessageBox
          windowId={taskManagerWindowId}
          title={tCommon('apps.taskManager')}
          icon="warning"
          message={t(`users.${question}Confirm`)}
          confirmLabel={tCommon('dialog.yes')}
          cancelLabel={tCommon('dialog.no')}
          onConfirm={() => {
            setQuestion(null);
            // Déconnecté, on retrouve l'écran d'accueil ; les programmes restent ouverts.
            if (question === 'logOff') useSystemStore.getState().requestLogoff();
            else useSystemStore.getState().lock();
          }}
          onCancel={() => setQuestion(null)}
        />
      )}
      {isWriting && (
        <MessageDialog
          windowId={taskManagerWindowId}
          onClose={() => setIsWriting(false)}
          onSend={(subject, body) => {
            const date = new Date().toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' });
            setMessage({ title: subject, text: `${t('users.message.received', { name: currentUser?.name, date })}\n\n${body}` });
          }}
        />
      )}
      {message && (
        <MessageBox
          windowId={taskManagerWindowId}
          title={message.title}
          icon="info"
          message={message.text}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setMessage(null)}
        />
      )}
    </div>
  );
};
