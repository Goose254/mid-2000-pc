import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/components/atoms/Input/Input';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { findAccount } from '../taskStore';

interface PasswordDialogProps {
  windowId: string;
  account: string;
  /** Le mot de passe est celui du compte. */
  onAccept: () => void;
  onClose: () => void;
}

/** « Définir le mot de passe » : vérifié contre celui du compte, jamais conservé. */
export const PasswordDialog: React.FC<PasswordDialogProps> = ({ windowId, account, onAccept, onClose }) => {
  const { t } = useTranslation('ScheduledTasks');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const owner = findAccount(account);
    if (password !== confirmation) setError('mismatch');
    else if (!owner || (owner.password ?? '') !== password) setError('account');
    else {
      onAccept();
      return true;
    }
    return false;
  };
  const field = (label: string, value: string, onChange: (value: string) => void) => (
    <Input type="password" autoComplete="off" aria-label={label} value={value} onChange={({ target }) => onChange(target.value)} />
  );
  return (
    <PageDialog windowId={windowId} title={t('password.title')} size={[328, 133]} ok={[70, 94]} cancel={[183, 94]} onSubmit={submit} onClose={onClose}>
      <At box={[14, 26, 134]}>{t('password.password')}</At>
      <At box={[152, 22, 166, 22]}>{field(t('password.password'), password, setPassword)}</At>
      <At box={[14, 55, 136]}>{t('password.confirm')}</At>
      <At box={[152, 50, 166, 22]}>{field(t('password.confirm'), confirmation, setConfirmation)}</At>
      {error && <MessageBox windowId={windowId} title={t('service')} icon="error" message={t(`error.${error}`)} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </PageDialog>
  );
};
