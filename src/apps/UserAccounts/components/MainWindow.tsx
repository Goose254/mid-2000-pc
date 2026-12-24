import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './styles.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { isLastAdmin, UserAccount, useUsersStore, validateUserName } from '@/common/stores/usersStore';
import { useHistoryButtons } from '@/common/utils/useHistoryButtons';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import AccountsIcon from '@/assets/icons/user-accounts.svg';
import LogonIcon from '@/assets/icons/log-off.svg';
import HomeIcon from '@/assets/icons/control-panel.svg';
import { NamePage, Page, PasswordPage, PicturePage, TypePage } from './pages';

type View =
  | { page: 'home' }
  | { page: 'pick' }
  | { page: 'createName'; name?: string }
  | { page: 'createType'; name: string }
  | { page: 'account' | 'rename' | 'picture' | 'type' | 'password' | 'removePassword' | 'delete'; userId: string };

const HOME: View = { page: 'home' };

interface TaskLinkProps {
  label: string;
  icon?: string;
  onClick?: () => void;
}

/** Lien de tâche ; grisé quand la fonction n'existe pas ici. */
const TaskLink: React.FC<TaskLinkProps> = ({ label, icon, onClick }) => (
  <button type="button" className={styles.taskLink} disabled={!onClick} onClick={onClick}>
    {icon ? <img src={icon} alt="" /> : <span className={styles.taskArrow} />}
    <span>{label}</span>
  </button>
);

export const UserAccountsMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('common', { keyPrefix: 'userAccounts' });
  const store = useUsersStore();
  const { users, currentUserId } = store;
  const currentUser = users.find((user) => user.id === currentUserId);
  // Un compte limité ne modifie que lui-même.
  const canManage = currentUser?.isAdmin ?? true;

  const [history, setHistory] = useState<View[]>([HOME]);
  const requested = history[history.length - 1];
  const user = 'userId' in requested ? users.find(({ id }) => id === requested.userId) : undefined;
  // Compte supprimé depuis (Gestionnaire des tâches, autre page) : retour à l'accueil.
  const view = 'userId' in requested && !user ? HOME : requested;

  const go = (next: View) => setHistory([...history, next]);
  const goBack = () => setHistory(history.length > 1 ? history.slice(0, -1) : [HOME]);
  useHistoryButtons(windowId, (step) => step < 0 && goBack());
  const goHome = () => setHistory([HOME]);
  /** Après une modification, on revient à la fiche du compte. */
  const change = (action: () => void) => {
    action();
    goBack();
  };

  const describe = (account: UserAccount) =>
    [
      t(account.isAdmin ? 'administrator' : 'limited'),
      account.password && t('passwordProtected'),
      account.id === currentUserId && t('connected'),
    ]
      .filter(Boolean)
      .join('\n');

  const accountTile = (account: UserAccount) => (
    <button
      key={account.id}
      type="button"
      className={styles.accountTile}
      onClick={() => go({ page: 'account', userId: account.id })}
    >
      <Avatar avatar={account.avatar} name={account.name} size={48} framed />
      <span>
        <strong>{account.name}</strong>
        <small>{describe(account)}</small>
      </span>
    </button>
  );
  const accountGrid = (
    <div className={styles.accountGrid}>{(canManage || !currentUser ? users : [currentUser]).map(accountTile)}</div>
  );

  const renderHome = () => (
    <>
      <h2 className={styles.mainHeading}>{t('home.pickTask')}</h2>
      <div className={styles.taskList}>
        {canManage && <TaskLink label={t('home.taskModify')} onClick={() => go({ page: 'pick' })} />}
        {canManage && <TaskLink label={t('home.taskCreate')} onClick={() => go({ page: 'createName' })} />}
        <TaskLink label={t('home.taskLogon')} />
      </div>
      <h2 className={styles.mainHeading}>{t('home.orPickAccount')}</h2>
      {accountGrid}
    </>
  );

  const renderAccount = (account: UserAccount) => {
    const isMe = account.id === currentUserId;
    const link = (label: string, page: 'rename' | 'picture' | 'type' | 'password' | 'removePassword' | 'delete') => (
      <TaskLink label={t(label)} onClick={() => go({ page, userId: account.id })} />
    );
    return (
      <>
        <div className={styles.accountHeader}>
          <h2 className={styles.mainHeading}>{t('detail.question', { name: account.name })}</h2>
          {accountTile(account)}
        </div>
        <div className={styles.taskList}>
          {canManage && link('detail.changeName', 'rename')}
          {link(account.password ? 'detail.changePassword' : 'detail.createPassword', 'password')}
          {account.password && link('detail.removePassword', 'removePassword')}
          {link('detail.changePicture', 'picture')}
          {canManage && link('detail.changeType', 'type')}
          {canManage && (isMe || isLastAdmin(users, account.id) ? <TaskLink label={t('detail.deleteAccount')} /> : link('detail.deleteAccount', 'delete'))}
        </div>
        {canManage && isMe && <p className={styles.note}>{t('detail.cannotDeleteSelf')}</p>}
        {!isMe && isLastAdmin(users, account.id) && <p className={styles.note}>{t('detail.cannotDeleteAdmin')}</p>}
      </>
    );
  };

  const renderPage = () => {
    switch (view.page) {
      case 'home':
        return renderHome();
      case 'pick':
        return (
          <>
            <h2 className={styles.mainHeading}>{t('pick.title')}</h2>
            {accountGrid}
          </>
        );
      case 'createName':
        return (
          <NamePage
            heading={t('create.title')}
            label={t('create.nameLabel')}
            submitLabel={t('create.next')}
            initialName={view.name}
            validate={(name) => validateUserName(users, name)}
            // Le nom tapé est gardé pour le bouton « Précédent ».
            onSubmit={(name) =>
              setHistory([...history.slice(0, -1), { page: 'createName', name }, { page: 'createType', name }])
            }
            onCancel={goHome}
          />
        );
      case 'createType':
        return (
          <TypePage
            heading={t('create.typeTitle')}
            submitLabel={t('create.button')}
            initialIsAdmin
            onSubmit={(isAdmin) => {
              store.addUser(view.name, undefined, isAdmin);
              goHome();
            }}
            onCancel={goHome}
          />
        );
    }
    if (!user) return null;
    switch (view.page) {
      case 'account':
        return renderAccount(user);
      case 'rename':
        return (
          <NamePage
            heading={t('rename.title', { name: user.name })}
            label={t('rename.label', { name: user.name })}
            submitLabel={t('rename.button')}
            initialName={user.name}
            validate={(name) => validateUserName(users, name, user.id)}
            onSubmit={(name) => change(() => store.renameUser(user.id, name))}
            onCancel={goBack}
          />
        );
      case 'picture':
        return (
          <PicturePage user={user} onSubmit={(avatar) => change(() => store.setAvatar(user.id, avatar))} onCancel={goBack} />
        );
      case 'type':
        return (
          <TypePage
            heading={t('type.title', { name: user.name })}
            submitLabel={t('type.button')}
            initialIsAdmin={!!user.isAdmin}
            isLocked={isLastAdmin(users, user.id)}
            onSubmit={(isAdmin) => change(() => store.setAccountType(user.id, isAdmin))}
            onCancel={goBack}
          />
        );
      case 'password':
        return (
          <PasswordPage
            user={user}
            isCurrentUser={user.id === currentUserId}
            onSubmit={(password, hint) => change(() => store.setPassword(user.id, password, hint))}
            onCancel={goBack}
          />
        );
      case 'removePassword':
        return (
          <Page
            heading={t('removePassword.title', { name: user.name })}
            submitLabel={t('removePassword.button')}
            onSubmit={() => change(() => store.setPassword(user.id, ''))}
            onCancel={goBack}
          >
            <p>{t('removePassword.text')}</p>
          </Page>
        );
      case 'delete':
        return (
          <Page
            heading={t('delete.title', { name: user.name })}
            submitLabel={t('delete.button')}
            onSubmit={() => {
              store.removeUser(user.id);
              goHome();
            }}
            onCancel={goBack}
          >
            <p>{t('delete.text')}</p>
          </Page>
        );
    }
  };

  const isHome = view.page === 'home';
  return (
    <div className={styles.applet}>
      <div className={styles.navBar}>
        <button type="button" disabled={isHome} onClick={goBack}>
          <span className={styles.backArrow} />
          {t('back')}
        </button>
        <button type="button" disabled={isHome} onClick={goHome}>
          <img src={HomeIcon} alt="" />
          {t('homePage')}
        </button>
      </div>

      <div className={styles.content}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <img src={AccountsIcon} alt="" />
            <h1>{t('title')}</h1>
          </div>
          <div className={styles.sidebarPanel}>
            <h3>{t('detail.relatedTasks')}</h3>
            {canManage && <TaskLink icon={AccountsIcon} label={t('detail.relManageOther')} onClick={() => go({ page: 'pick' })} />}
            {canManage && <TaskLink icon={AccountsIcon} label={t('home.taskCreate')} onClick={() => go({ page: 'createName' })} />}
            <TaskLink icon={LogonIcon} label={t('home.seeAlsoManagePasswords')} />
          </div>
        </aside>
        {/* Une page par vue : ses champs repartent de zéro. */}
        <main key={`${view.page}-${history.length}`} className={styles.main}>
          {renderPage()}
        </main>
      </div>
    </div>
  );
};
