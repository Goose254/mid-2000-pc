import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { entryToItem } from '@/apps/Explorer/items';
import { getBaseName, useFsStore } from '@/common/fs';
import { fsErrorMessage, renameEntry } from '@/common/fs/operations';
import { useComputerStore } from '@/common/stores/computerStore';
import { followRename } from '@/common/stores/startMenuItemsStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useCurrentUser, useUsersStore } from '@/common/stores/usersStore';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { PropertiesDialog } from '@/components/organisms/PropertiesDialog/PropertiesDialog';

/** « Renommer » : la boîte 8192 de shell32. */
const RenameDialog: React.FC<{ path: string; onClose: () => void }> = ({ path, onClose }) => {
  const { t } = useTranslation();
  const extension = /\.(lnk|url)$/i.exec(getBaseName(path))?.[0] ?? '';
  const former = getBaseName(path).slice(0, getBaseName(path).length - extension.length);
  const [name, setName] = useState(former);
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    if (name.trim() === former) return true;
    try {
      followRename(path, renameEntry(path, name.trim() + extension));
      return true;
    } catch (failure) {
      setError(fsErrorMessage(failure));
      return false;
    }
  };
  return (
    <PageDialog title={t('startMenu.rename.title')} size={[354, 89]} ok={[185, 54]} cancel={[266, 54]} isValid={name.trim() !== ''} onSubmit={submit} onClose={onClose}>
      <At box={[11, 15, 80]}>{t('startMenu.rename.newName')}</At>
      <At box={[95, 11, 245, 22]}>
        <Input autoFocus aria-label={t('startMenu.rename.newName')} value={name} onFocus={({ target }) => target.select()} onChange={({ target }) => setName(target.value)} />
      </At>
      {error && <MessageBox title={t('files.renameErrorTitle')} icon="error" message={error} confirmLabel={t('dialog.ok')} onConfirm={() => setError(null)} />}
    </PageDialog>
  );
};

/** « Exécuter en tant que » : la boîte 1007 de shell32, sans la protection qu'on ne simule pas. */
const RunAsDialog: React.FC<{ open: () => void; onClose: () => void }> = ({ open, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'startMenu.runAs' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const users = useUsersStore((state) => state.users);
  const current = useCurrentUser();
  const computer = useComputerStore((state) => state.name);
  const [isOther, setIsOther] = useState(false);
  const [name, setName] = useState(() => users.find(({ id }) => id !== current?.id)?.name ?? '');
  const [password, setPassword] = useState('');
  const [isRefused, setIsRefused] = useState(false);
  const submit = () => {
    const typed = name.replace(/^.*\\/, '').trim().toLowerCase();
    const account = users.find((user) => user.name.toLowerCase() === typed);
    if (isOther && (!account || (account.password ?? '') !== password)) {
      setIsRefused(true);
      return false;
    }
    open();
    return true;
  };
  return (
    <PageDialog title={t('title')} size={[378, 206]} ok={[209, 174]} cancel={[288, 174]} onSubmit={submit} onClose={onClose}>
      <At box={[12, 14, 350]}>{t('question')}</At>
      <At box={[12, 50, 350]}>
        <Radio name="run-as" label={t('current', { name: `${computer}\\${current?.name ?? ''}` })} checked={!isOther} onChange={() => setIsOther(false)} />
      </At>
      <At box={[12, 76, 350]}>
        <Radio name="run-as" label={t('other')} checked={isOther} onChange={() => setIsOther(true)} />
      </At>
      <At box={[30, 107, 110]}>{t('userName')}</At>
      <At box={[145, 103, 218, 22]}>
        <Input aria-label={t('userName')} disabled={!isOther} dropdownOptions={users.map((user) => user.name)} value={name} onDropdownValueSelect={setName} onChange={({ target }) => setName(target.value)} />
      </At>
      <At box={[30, 135, 110]}>{t('password')}</At>
      <At box={[145, 131, 218, 22]}>
        <Input type="password" autoComplete="off" aria-label={t('password')} disabled={!isOther} value={password} onChange={({ target }) => setPassword(target.value)} />
      </At>
      {isRefused && <MessageBox title={t('title')} icon="error" message={t('refused')} confirmLabel={tDialog('ok')} onConfirm={() => setIsRefused(false)} />}
    </PageDialog>
  );
};

/** Boîtes demandées par les menus contextuels du menu Démarrer : elles lui survivent. */
export const StartMenuDialogs: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const { dialog, setDialog } = useStartMenuStore();
  const close = () => setDialog(null);
  switch (dialog?.kind) {
    case 'rename':
      return <RenameDialog path={dialog.path} onClose={close} />;
    case 'runAs':
      return <RunAsDialog open={dialog.open} onClose={close} />;
    case 'properties': {
      const stat = useFsStore.getState().stat(dialog.path);
      return stat && <PropertiesDialog target={entryToItem(stat)} tab={dialog.tab} onClose={close} />;
    }
    case 'message':
      return (
        <MessageBox
          title={dialog.title}
          icon={dialog.icon}
          message={dialog.text}
          confirmLabel={t(dialog.onConfirm ? 'yes' : 'ok')}
          onConfirm={() => {
            close();
            dialog.onConfirm?.();
          }}
          cancelLabel={dialog.onConfirm && t('no')}
          onCancel={close}
        />
      );
    default:
      return null;
  }
};
