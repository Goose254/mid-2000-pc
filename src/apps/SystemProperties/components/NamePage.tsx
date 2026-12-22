import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './system.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import ComputerIcon from '@/assets/panels/system-name.png';

export interface ComputerDraft {
  name: string;
  description: string;
  workgroup: string;
  dnsSuffix: string;
}

/** Sans suffixe DNS, Windows XP laisse un point à la fin du nom complet. */
const fullName = ({ name, dnsSuffix }: Pick<ComputerDraft, 'name' | 'dnsSuffix'>): string => `${name}.${dnsSuffix}`;

interface NamePageProps {
  windowId: string;
  draft: ComputerDraft;
  onEdit: (changes: Partial<ComputerDraft>) => void;
}

/** Onglet « Nom de l'ordinateur ». */
export const NamePage: React.FC<NamePageProps> = ({ windowId, draft, onEdit }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'name' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [isRenaming, setIsRenaming] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);

  return (
    <DialogPage size={[378, 354]}>
      <At box={[10, 11, 32, 32]}><img src={ComputerIcon} alt="" /></At>
      <At box={[60, 15, 308, 26]}>{t('note')}</At>
      <At box={[10, 52, 116, 26]}>{t('description')}</At>
      <At box={[135, 54, 232, 20]}>
        <Input aria-label={t('description')} value={draft.description} maxLength={60} onChange={({ target }) => onEdit({ description: target.value })} />
      </At>
      <At box={[135, 81, 232]}>{t('example')}</At>
      <At box={[10, 109, 116, 26]}>{t('fullName')}</At>
      <At box={[135, 114, 232, 20]} className={styles.value}>{fullName(draft)}</At>
      <At box={[10, 143, 116, 13]}>{t('workgroup')}</At>
      <At box={[135, 143, 232, 20]} className={styles.value}>{draft.workgroup}</At>
      <At box={[10, 172, 267, 39]}>{t('rename')}</At>
      <At box={[292, 172, 75, 23]}><Button onClick={() => setIsRenaming(true)}>{t('change')}</Button></At>
      {isRenaming && (
        <RenameDialog
          windowId={windowId}
          draft={draft}
          onClose={() => setIsRenaming(false)}
          onSubmit={(changes) => {
            onEdit(changes);
            if (changes.workgroup !== draft.workgroup) setWelcome(changes.workgroup);
          }}
        />
      )}
      {welcome !== null && (
        <MessageBox windowId={windowId} title={t('changeTitle')} icon="info" message={t('welcome', { name: welcome })} confirmLabel={tDialog('ok')} onConfirm={() => setWelcome(null)} />
      )}
    </DialogPage>
  );
};

type Names = Pick<ComputerDraft, 'name' | 'workgroup' | 'dnsSuffix'>;

/** Ce que Windows reproche à un nom, ou `null`. */
const nameError = ({ name, workgroup }: Names): 'badCharacters' | 'onlyDigits' | 'sameAsGroup' | null => {
  if (!/^[A-Z0-9-]{1,15}$/.test(name)) return 'badCharacters';
  if (/^\d+$/.test(name)) return 'onlyDigits';
  return name === workgroup ? 'sameAsGroup' : null;
};

/** « Modification du nom d'ordinateur ». */
const RenameDialog: React.FC<{ windowId: string; draft: Names; onSubmit: (names: Names) => void; onClose: () => void }> = ({ windowId, draft, onSubmit, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'name' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [name, setName] = useState(draft.name);
  const [workgroup, setWorkgroup] = useState(draft.workgroup);
  const [dnsSuffix, setDnsSuffix] = useState(draft.dnsSuffix);
  const [isMore, setIsMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const names: Names = { name: name.trim().toUpperCase(), workgroup: workgroup.trim().toUpperCase(), dnsSuffix };

  return (
    <PageDialog
      windowId={windowId}
      title={t('changeTitle')}
      size={[321, 359]}
      ok={[154, 325]}
      cancel={[236, 325]}
      isValid={names.name !== '' && names.workgroup !== ''}
      onClose={onClose}
      onSubmit={() => {
        const reason = nameError(names);
        if (reason) setError(t(reason, { name: names.name }));
        else onSubmit(names);
        return !reason;
      }}
    >
      <At box={[10, 11, 300]}>{t('changeNote')}</At>
      <At box={[10, 70, 300]}>{t('computerName')}</At>
      <At box={[10, 86, 300, 23]}><Input aria-label={t('computerName')} value={name} maxLength={15} onChange={({ target }) => setName(target.value)} /></At>
      <At box={[10, 117, 300]}>{t('fullName')}</At>
      <At box={[10, 133, 300, 23]} className={styles.value}>{fullName(names)}</At>
      <At box={[236, 166, 75, 23]}><Button onClick={() => setIsMore(true)}>{t('more')}</Button></At>
      <At box={[10, 197, 300]}>{t('workgroup')}</At>
      <At box={[10, 213, 300, 23]}><Input aria-label={t('workgroup')} value={workgroup} maxLength={15} onChange={({ target }) => setWorkgroup(target.value)} /></At>
      {isMore && <SuffixDialog windowId={windowId} name={names.name} suffix={dnsSuffix} onSubmit={setDnsSuffix} onClose={() => setIsMore(false)} />}
      {error && <MessageBox windowId={windowId} title={t('changeTitle')} icon="error" message={error} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </PageDialog>
  );
};

/** « Nom d'ordinateur NetBIOS et suffixe DNS ». */
const SuffixDialog: React.FC<{ windowId: string; name: string; suffix: string; onSubmit: (suffix: string) => void; onClose: () => void }> = ({ windowId, name, suffix, onSubmit, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'suffix' });
  const [value, setValue] = useState(suffix);
  const [follows, setFollows] = useState(true);
  return (
    <PageDialog
      windowId={windowId}
      title={t('title')}
      size={[444, 203]}
      ok={[280, 169]}
      cancel={[362, 169]}
      isValid={/^[a-z0-9.-]*$/i.test(value.trim())}
      onSubmit={() => onSubmit(value.trim().replace(/^\.+|\.+$/g, ''))}
      onClose={onClose}
    >
      <At box={[10, 11, 400]}>{t('suffix')}</At>
      <At box={[10, 28, 369, 23]}><Input aria-label={t('suffix')} value={value} maxLength={60} onChange={({ target }) => setValue(target.value)} /></At>
      <At box={[10, 60, 424, 16]}><Checkbox label={t('follows')} checked={follows} onChange={({ target }) => setFollows(target.checked)} /></At>
      <At box={[10, 93, 300]}>{t('netbios')}</At>
      <At box={[10, 109, 200, 23]}><Input aria-label={t('netbios')} value={name} disabled readOnly /></At>
      <At box={[10, 141, 248, 42]}>{t('note')}</At>
    </PageDialog>
  );
};
