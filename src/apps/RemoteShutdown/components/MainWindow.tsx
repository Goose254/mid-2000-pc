import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './remoteShutdown.module.scss';

import { requestRemoteShutdown } from '@/apps/CommandPrompt/networkTools';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { findHost, Host, visibleHosts } from '@/common/network/hosts';
import { useComputerStore } from '@/common/stores/computerStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';

const ACTIONS = ['s', 'r', 'a'] as const;
/** Raisons proposées, planifiées ou non ; celles de Windows XP. */
const REASONS = {
  planned: ['hardware', 'installation', 'upgrade', 'configuration', 'application', 'other'],
  unplanned: ['hardware', 'installation', 'upgrade', 'configuration', 'hung', 'unstable', 'application', 'other'],
};

interface NamesProps {
  label: string;
  names: string[];
  selected: string | null;
  onSelect: (name: string) => void;
}

const Names: React.FC<NamesProps> = ({ label, names, selected, onSelect }) => (
  <select size={2} aria-label={label} className={styles.list} value={selected ?? ''} onChange={({ target }) => onSelect(target.value)}>
    {names.map((name) => <option key={name}>{name}</option>)}
  </select>
);

/** « Ajouter des ordinateurs » : un nom par ligne. */
const AddDialog: React.FC<{ windowId: string; onAdd: (names: string[]) => void; onClose: () => void }> = ({ windowId, onAdd, onClose }) => {
  const { t } = useTranslation('RemoteShutdown');
  const [text, setText] = useState('');
  return (
    <PageDialog windowId={windowId} title={t('addTitle')} size={[237, 125]} ok={[68, 88]} cancel={[152, 88]} onSubmit={() => onAdd(text.split(/[\s,;]+/).filter(Boolean))} onClose={onClose}>
      <At box={[10, 11, 216, 70]}>
        <textarea
          data-autofocus=""
          aria-label={t('addTitle')}
          className={styles.area}
          value={text}
          onChange={({ target }) => setText(target.value)}
          onKeyDown={(event) => event.key === 'Enter' && event.stopPropagation()}
        />
      </At>
    </PageDialog>
  );
};

/** « Parcourir les ordinateurs » : ceux du groupe de travail. */
const BrowseDialog: React.FC<{ windowId: string; onAdd: (names: string[]) => void; onClose: () => void }> = ({ windowId, onAdd, onClose }) => {
  const { t } = useTranslation('RemoteShutdown');
  const workgroup = useComputerStore((state) => state.workgroup);
  const [domain, setDomain] = useState(workgroup);
  const search = (): Host[] => (domain.trim().toLowerCase() === workgroup.toLowerCase() ? visibleHosts() : []);
  const [hosts, setHosts] = useState(search);
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <PageDialog windowId={windowId} title={t('browseTitle')} size={[288, 258]} ok={[207, 167]} cancel={[207, 198]} onSubmit={() => onAdd(chosen ? [chosen] : [])} onClose={onClose}>
      <At box={[24, 11, 141]}>{t('domain')}</At>
      <At box={[22, 31, 141, 21]}><Input aria-label={t('domain')} value={domain} onChange={({ target }) => setDomain(target.value)} /></At>
      <At box={[22, 65, 160]}>{t('found')}</At>
      <At box={[20, 83, 141, 136]}><Names label={t('found')} names={hosts.map(({ name }) => name)} selected={chosen} onSelect={setChosen} /></At>
      <At box={[182, 21, 100]}>{t('browseHint')}</At>
      <At box={[207, 136, 75, 23]}><Button onClick={() => setHosts(search())}>{t('refresh')}</Button></At>
      <At box={[20, 229, 202]}>{t('listed', { count: hosts.length })}</At>
    </PageDialog>
  );
};

export const RemoteShutdownMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('RemoteShutdown');
  const [names, setNames] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [action, setAction] = useState<(typeof ACTIONS)[number]>('s');
  const [warns, setWarns] = useState(true);
  const [delay, setDelay] = useState('20');
  const [isPlanned, setIsPlanned] = useState(true);
  const [reason, setReason] = useState('other');
  const [comment, setComment] = useState('');
  const [open, setOpen] = useState<'add' | 'browse' | null>(null);
  const [failures, setFailures] = useState<string[]>([]);
  const kind = isPlanned ? 'planned' : 'unplanned';
  const close = () => useWindowsStore.getState().closeWindow(windowId);

  const add = (added: string[]) => {
    const clean = added.map((name) => name.replace(/^\\\\/, '').toUpperCase());
    setNames((previous) => [...new Set([...previous, ...clean])]);
  };

  const submit = () => {
    const errors = names.flatMap((name) => {
      const code = requestRemoteShutdown(findHost(name), { action, delay: warns ? Number(delay) || 0 : 0, comment, isForced: false });
      return code === null ? [] : [`${name} : ${t(`CommandPrompt:net.error.${code}`)}(${code})`];
    });
    if (errors.length > 0) setFailures(errors);
    else close();
  };

  return (
    <div className={styles.window}>
      <DialogPage isDialog size={[344, 510]}>
        <At box={[21, 6, 90]}>{t('computers')}</At>
        <At box={[21, 28, 188, 93]}><Names label={t('computers')} names={names} selected={selected} onSelect={setSelected} /></At>
        <At box={[220, 28, 81, 28]}><Button onClick={() => setOpen('add')}>{t('add')}</Button></At>
        <At box={[220, 60, 81, 28]}>
          <Button
            disabled={selected === null}
            onClick={() => {
              setNames(names.filter((name) => name !== selected));
              setSelected(null);
            }}
          >
            {t('remove')}
          </Button>
        </At>
        <At box={[220, 94, 81, 28]}><Button onClick={() => setOpen('browse')}>{t('browse')}</Button></At>
        <At box={[20, 130, 310]}>{t('question')}</At>
        <At box={[20, 150, 171]}>
          <Select aria-label={t('question')} value={action} onChange={({ target }) => setAction(target.value as typeof action)}>
            {ACTIONS.map((id) => <option key={id} value={id}>{t(`action.${id}`)}</option>)}
          </Select>
        </At>
        <At box={[20, 179, 230]}><Checkbox label={t('warn')} checked={warns} disabled={action === 'a'} onChange={({ target }) => setWarns(target.checked)} /></At>
        <At box={[39, 200, 200]}>{t('delay')}</At>
        <At box={[39, 216, 42, 20]}>
          <Input aria-label={t('delay')} inputMode="numeric" value={delay} disabled={!warns || action === 'a'} onChange={({ target }) => setDelay(target.value.replace(/\D/g, '').slice(0, 5))} />
        </At>
        <At box={[92, 219, 60]}>{t('seconds')}</At>
        <PageGroup box={[21, 257, 300, 205]} label={t('tracker')}>
          <At box={[28, 276, 286]}>{t('reasonHint')}</At>
          <At box={[30, 315, 60]}>{t('option')}</At>
          <At box={[240, 312, 78]}><Checkbox label={t('isPlanned')} checked={isPlanned} onChange={({ target }) => { setIsPlanned(target.checked); setReason('other'); }} /></At>
          <At box={[28, 333, 278]}>
            <Select aria-label={t('option')} value={reason} onChange={({ target }) => setReason(target.value)}>
              {REASONS[kind].map((id) => <option key={id} value={id}>{t(`${kind}.${id}`)}</option>)}
            </Select>
          </At>
          <At box={[28, 357, 284]}>{t(`why.${reason}`)}</At>
          <At box={[27, 387, 100]}>{t('comment')}</At>
          <At box={[27, 403, 282, 50]}>
            <textarea aria-label={t('comment')} className={styles.area} maxLength={127} value={comment} onChange={({ target }) => setComment(target.value)} />
          </At>
        </PageGroup>
        <At box={[132, 468, 90, 28]}><Button disabled={names.length === 0} onClick={submit}>OK</Button></At>
        <At box={[234, 468, 87, 28]}><Button onClick={close}>{t('cancel')}</Button></At>
      </DialogPage>
      {open === 'add' && <AddDialog windowId={windowId} onAdd={add} onClose={() => setOpen(null)} />}
      {open === 'browse' && <BrowseDialog windowId={windowId} onAdd={add} onClose={() => setOpen(null)} />}
      {failures.length > 0 && <MessageBox windowId={windowId} title={t('title')} icon="error" message={failures.join('\n')} confirmLabel="OK" onConfirm={() => setFailures([])} />}
    </div>
  );
};
