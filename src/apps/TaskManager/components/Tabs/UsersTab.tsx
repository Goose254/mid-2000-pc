import React, { useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './tabs.module.scss';

import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser, UserAccount } from '@/common/stores/usersStore';
import { Button } from '@/components/atoms/Button/Button';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { TabTable } from './TabTable';

interface UsersTabProps {
  taskManagerWindowId: string;
}

const columnHelper = createColumnHelper<UserAccount>();

/** Sessions ouvertes : seul le compte connecté en a une, sur la console. */
export const TaskManagerUsersTab: React.FC<UsersTabProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const { t: tCommon } = useTranslation();
  const currentUser = useCurrentUser();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const sessions = useMemo(() => (currentUser ? [currentUser] : []), [currentUser]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('name', { header: t('users.user'), size: 150 }),
      columnHelper.display({ id: 'sessionId', header: t('users.id'), cell: () => '0', size: 55 }),
      columnHelper.display({ id: 'status', header: t('users.status'), cell: () => t('users.active'), size: 70 }),
      columnHelper.display({ id: 'client', header: t('users.client'), cell: () => '', size: 100 }),
      columnHelper.display({ id: 'session', header: t('users.session'), cell: () => t('users.console'), size: 80 }),
    ],
    [t]
  );

  return (
    <div className={styles.tabContent}>
      <TabTable
        data={sessions}
        columns={columns}
        getRowId={(user) => user.id}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
      <div className={styles.buttons}>
        <Button disabled>{t('users.disconnect')}</Button>
        <Button disabled={selectedId === null} onClick={() => setIsConfirming(true)}>
          {t('users.logOff')}
        </Button>
        <Button disabled>{t('users.sendMessage')}</Button>
      </div>

      {isConfirming && (
        <MessageBox
          windowId={taskManagerWindowId}
          title={tCommon('apps.taskManager')}
          icon="warning"
          message={t('users.logOffConfirm')}
          confirmLabel={tCommon('dialog.yes')}
          cancelLabel={tCommon('dialog.no')}
          onConfirm={() => {
            setIsConfirming(false);
            useSystemStore.getState().requestLogoff();
          }}
          onCancel={() => setIsConfirming(false)}
        />
      )}
    </div>
  );
};
