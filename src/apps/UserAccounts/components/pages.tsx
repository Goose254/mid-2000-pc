import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './styles.module.scss';

import { UserAccount, UserNameError } from '@/common/stores/usersStore';
import { AVATARS } from '@/common/utils/avatars';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';

const useAccountsText = () => useTranslation('common', { keyPrefix: 'userAccounts' }).t;

interface PageProps {
  heading: string;
  /** Bouton de validation, aussi déclenché par Entrée. */
  submitLabel: string;
  canSubmit?: boolean;
  error?: string | null;
  onSubmit: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

/** Page de l'applet : titre, contenu, puis les boutons « valider » et « Annuler ». */
export const Page: React.FC<PageProps> = ({ heading, submitLabel, canSubmit = true, error, onSubmit, onCancel, children }) => {
  const t = useAccountsText();
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <h2 className={styles.mainHeading}>{heading}</h2>
      {children}
      {error && (
        <p className={styles.errorText} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actionRow}>
        <Button type="submit" disabled={!canSubmit}>
          {submitLabel}
        </Button>
        <Button type="button" onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
    </form>
  );
};

interface NamePageProps {
  heading: string;
  label: string;
  submitLabel: string;
  initialName?: string;
  /** Raison du refus, ou `null` si le nom convient. */
  validate: (name: string) => UserNameError | null;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}

export const NamePage: React.FC<NamePageProps> = ({ heading, label, submitLabel, initialName = '', validate, onSubmit, onCancel }) => {
  const t = useAccountsText();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<UserNameError | null>(null);
  const submit = () => {
    const refusal = validate(name);
    setError(refusal);
    if (refusal === null) onSubmit(name);
  };
  return (
    <Page
      heading={heading}
      submitLabel={submitLabel}
      canSubmit={name.trim() !== ''}
      error={error && t(`nameError.${error}`, { name: name.trim() })}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <label className={styles.field}>
        {label}
        <Input
          value={name}
          autoFocus
          maxLength={20}
          wrapperClassName={styles.textField}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <p className={styles.note}>{t('nameNote')}</p>
    </Page>
  );
};

interface TypePageProps {
  heading: string;
  submitLabel: string;
  initialIsAdmin: boolean;
  /** Seul administrateur : son type ne peut pas changer. */
  isLocked?: boolean;
  onSubmit: (isAdmin: boolean) => void;
  onCancel: () => void;
}

export const TypePage: React.FC<TypePageProps> = ({ heading, submitLabel, initialIsAdmin, isLocked, onSubmit, onCancel }) => {
  const t = useAccountsText();
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);
  return (
    <Page heading={heading} submitLabel={submitLabel} onSubmit={() => onSubmit(isAdmin)} onCancel={onCancel}>
      <div className={styles.radioRow} role="radiogroup">
        {[true, false].map((admin) => (
          <Radio
            key={String(admin)}
            name="account-type"
            label={t(admin ? 'administrator' : 'limited')}
            checked={isAdmin === admin}
            disabled={!admin && isLocked}
            onChange={() => setIsAdmin(admin)}
          />
        ))}
      </div>
      <p className={styles.typeDescription}>{t(isAdmin ? 'type.adminDesc' : 'type.limitedDesc')}</p>
      {isLocked && <p className={styles.note}>{t('type.lastAdmin')}</p>}
    </Page>
  );
};

interface PicturePageProps {
  user: UserAccount;
  onSubmit: (avatar: string) => void;
  onCancel: () => void;
}

export const PicturePage: React.FC<PicturePageProps> = ({ user, onSubmit, onCancel }) => {
  const t = useAccountsText();
  const [avatar, setAvatar] = useState(user.avatar);
  return (
    <Page
      heading={t('picture.title', { name: user.name })}
      submitLabel={t('picture.button')}
      onSubmit={() => onSubmit(avatar)}
      onCancel={onCancel}
    >
      <div className={styles.pictureRow}>
        <div className={styles.currentPicture}>
          <Avatar avatar={user.avatar} name={user.name} size={48} framed />
          {t('picture.current')}
        </div>
        <div className={styles.avatarPalette} role="radiogroup">
          {AVATARS.map(({ id }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={avatar === id}
              aria-label={t(`picture.names.${id}`)}
              title={t(`picture.names.${id}`)}
              className={`${styles.avatarChoice} ${avatar === id ? styles.avatarChoiceSelected : ''}`}
              onClick={() => setAvatar(id)}
              onDoubleClick={() => onSubmit(id)}
            >
              <Avatar avatar={id} name={user.name} size={48} />
            </button>
          ))}
        </div>
      </div>
    </Page>
  );
};

interface PasswordPageProps {
  user: UserAccount;
  /** Le mot de passe actuel n'est demandé qu'à son propriétaire. */
  isCurrentUser: boolean;
  onSubmit: (password: string, hint: string) => void;
  onCancel: () => void;
}

export const PasswordPage: React.FC<PasswordPageProps> = ({ user, isCurrentUser, onSubmit, onCancel }) => {
  const t = useAccountsText();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [hint, setHint] = useState('');
  const [error, setError] = useState<string | null>(null);
  const asksCurrent = isCurrentUser && !!user.password;

  const submit = () => {
    if (asksCurrent && current !== user.password) setError(t('password.wrongCurrent'));
    else if (password !== confirmation) setError(t('password.mismatch'));
    else onSubmit(password, hint);
  };
  const field = (label: string, value: string, onChange: (value: string) => void, type = 'password', autoFocus = false) => (
    <label className={styles.field}>
      {label}
      <Input
        type={type}
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        wrapperClassName={styles.textField}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );

  return (
    <Page
      heading={t(user.password ? 'password.changeTitle' : 'password.title', { name: user.name })}
      submitLabel={t(user.password ? 'password.changeButton' : 'password.button')}
      canSubmit={password !== ''}
      error={error}
      onSubmit={submit}
      onCancel={onCancel}
    >
      {asksCurrent && field(t('password.current'), current, setCurrent, 'password', true)}
      {field(t('password.field'), password, setPassword, 'password', !asksCurrent)}
      {field(t('password.confirm'), confirmation, setConfirmation)}
      {field(t('password.hint'), hint, setHint, 'text')}
      <p className={styles.note}>{t('password.hintNote')}</p>
    </Page>
  );
};
