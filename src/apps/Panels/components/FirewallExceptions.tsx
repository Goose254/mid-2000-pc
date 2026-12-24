import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { APP_REGISTRY, getAppName } from '@/apps/registry';
import { isInstalled } from '@/common/stores/componentsStore';
import type { FirewallException, FirewallProgram, FirewallScope, FirewallSettings } from '@/common/stores/securityStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { CheckList, DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import ProgramIcon from '@/assets/icons/program.svg';

interface ExceptionDialogProps {
  windowId: string;
  settings: FirewallSettings;
  /** Exception à modifier ; sans elle, on en ajoute une. */
  exception?: FirewallException;
  onEdit: (changes: Partial<FirewallSettings>) => void;
  onClose: () => void;
}

const ANYONE: FirewallScope = { kind: 'any', addresses: '' };

/** Programmes proposés : ceux du menu Démarrer qui sont installés, avec leur chemin. */
const listPrograms = () =>
  APP_REGISTRY.filter((app) => (app.startMenu?.length || app.programFolder) && app.executables[0].endsWith('.exe') && isInstalled(app.id))
    .map((app) => ({ name: getAppName(app), icon: app.icons.xsmall, path: `C:\\WINDOWS\\system32\\${app.executables[0]}` }))
    .sort((a, b) => a.name.localeCompare(b.name));

const nameFromPath = (path: string): string => path.split('\\').pop()?.replace(/\.\w+$/, '') ?? path;

/** Remplace l'exception modifiée, ou ajoute la nouvelle. */
const withException = (added: FirewallException[], exception: FirewallException): FirewallException[] =>
  added.some(({ id }) => id === exception.id) ? added.map((other) => (other.id === exception.id ? exception : other)) : [...added, exception];

/** « Ajouter un programme » et « Modifier un programme ». */
export const ProgramDialog: React.FC<ExceptionDialogProps> = ({ windowId, settings, exception, onEdit, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [programs] = useState(listPrograms);
  const [path, setPath] = useState(exception?.path ?? '');
  const [scope, setScope] = useState(exception?.scope ?? ANYONE);
  const [open, setOpen] = useState<'scope' | 'browse' | 'taken' | null>(null);
  const name = exception?.name ?? programs.find((program) => program.path === path)?.name ?? nameFromPath(path);

  const submit = () => {
    const id = `program:${path.toLowerCase()}`;
    if (!exception && settings.added.some((other) => other.id === id)) {
      setOpen('taken');
      return false;
    }
    onEdit({ added: withException(settings.added, { id: exception?.id ?? id, name, path, isOn: exception?.isOn ?? true, scope }) });
    return true;
  };
  const extras = (
    <>
      {open === 'scope' && <ScopeDialog windowId={windowId} scope={scope} onSubmit={setScope} onClose={() => setOpen(null)} />}
      {open === 'browse' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          isBrowse
          filters={[{ label: t('programFiles'), extensions: ['exe', 'com'] }]}
          onSelect={(chosen) => {
            setPath(chosen);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'taken' && <MessageBox windowId={windowId} title={t('windowTitle')} icon="warning" message={t('taken', { name })} confirmLabel={tDialog('ok')} onConfirm={() => setOpen(null)} />}
    </>
  );

  if (exception) {
    return (
      <PageDialog windowId={windowId} title={t('editProgram')} size={[375, 167]} ok={[213, 138]} cancel={[294, 138]} onSubmit={submit} onClose={onClose}>
        <At box={[10, 11, 358, 39]}>{t('editProgramNote')}</At>
        <At box={[20, 55, 84]}>{t('name')}</At>
        <At box={[112, 55, 250]}>{name}</At>
        <At box={[20, 84, 90]}>{t('path')}</At>
        <At box={[112, 80, 250, 23]}><Input aria-label={t('path')} readOnly value={path} /></At>
        <At box={[6, 138, 134, 23]}><Button onClick={() => setOpen('scope')}>{t('changeScope')}</Button></At>
        {extras}
      </PageDialog>
    );
  }
  return (
    <PageDialog windowId={windowId} title={t('addProgramTitle')} size={[387, 367]} ok={[220, 338]} cancel={[302, 338]} isValid={path !== ''} onSubmit={submit} onClose={onClose}>
      <At box={[10, 11, 366, 39]}>{t('addProgramNote')}</At>
      <At box={[10, 62, 345]}>{t('programList')}</At>
      <At box={[10, 80, 366, 195]}>
        <DetailsList
          label={t('programList')}
          columns={[{}]}
          rows={programs.map((program) => ({ id: program.path, icon: program.icon || ProgramIcon, cells: [program.name] }))}
          selected={path}
          onSelect={setPath}
        />
      </At>
      <At box={[10, 285, 95]}>{t('path')}</At>
      <At box={[108, 281, 188, 23]}><Input aria-label={t('path')} readOnly value={path} /></At>
      <At box={[302, 281, 75, 23]}><Button onClick={() => setOpen('browse')}>{t('browse')}</Button></At>
      <At box={[6, 338, 117, 23]}><Button onClick={() => setOpen('scope')}>{t('changeScope')}</Button></At>
      {extras}
    </PageDialog>
  );
};

/** « Ajouter un port » et « Modifier un port ». */
export const PortDialog: React.FC<ExceptionDialogProps> = ({ windowId, settings, exception, onEdit, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [name, setName] = useState(exception?.name ?? '');
  const [port, setPort] = useState(exception ? String(exception.port) : '');
  const [protocol, setProtocol] = useState<'TCP' | 'UDP'>(exception?.protocol ?? 'TCP');
  const [scope, setScope] = useState(exception?.scope ?? ANYONE);
  const [isScopeOpen, setIsScopeOpen] = useState(false);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);

  const submit = () => {
    const number = Number(port);
    const id = `port:${protocol}:${number}`;
    const other = settings.added.find((item) => item.id === id && item.id !== exception?.id);
    if (!Number.isInteger(number) || number < 1 || number > 65535) {
      setError({ title: t('badPortTitle'), message: t('badPort') });
      return false;
    }
    if (other) {
      setError({ title: t('windowTitle'), message: t('portTaken', { name, protocol, port: number, other: other.name }) });
      return false;
    }
    const rest = settings.added.filter((item) => item.id !== exception?.id);
    onEdit({ added: withException(rest, { id, name: name.trim(), port: number, protocol, isOn: exception?.isOn ?? true, scope }) });
    return true;
  };

  return (
    <PageDialog
      windowId={windowId}
      title={t(exception ? 'editPortTitle' : 'addPortTitle')}
      size={[387, 257]}
      ok={[225, 228]}
      cancel={[306, 228]}
      isValid={name.trim() !== '' && port !== ''}
      onSubmit={submit}
      onClose={onClose}
    >
      <At box={[6, 11, 372, 54]}>{t('portNote')}</At>
      <At box={[9, 95, 88]}>{t('name')}</At>
      <At box={[98, 91, 261, 23]}><Input aria-label={t('name')} value={name} maxLength={60} onChange={({ target }) => setName(target.value)} /></At>
      <At box={[9, 129, 88]}>{t('port')}</At>
      <At box={[98, 124, 261, 23]}><Input aria-label={t('port')} value={port} maxLength={5} onChange={({ target }) => setPort(target.value.replace(/\D/g, ''))} /></At>
      <At box={[98, 158, 62, 21]}><Radio name="protocol" label="TCP" checked={protocol === 'TCP'} onChange={() => setProtocol('TCP')} /></At>
      <At box={[182, 158, 62, 21]}><Radio name="protocol" label="UDP" checked={protocol === 'UDP'} onChange={() => setProtocol('UDP')} /></At>
      <At box={[6, 205, 375]}><PageLink onClick={() => openHelp('firewall')}>{t('portRisks')}</PageLink></At>
      <At box={[6, 228, 117, 23]}><Button onClick={() => setIsScopeOpen(true)}>{t('changeScope')}</Button></At>
      {isScopeOpen && <ScopeDialog windowId={windowId} scope={scope} onSubmit={setScope} onClose={() => setIsScopeOpen(false)} />}
      {error && <MessageBox windowId={windowId} title={error.title} icon="warning" message={error.message} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </PageDialog>
  );
};

/** Une adresse IP, seule ou suivie de son masque. */
const isAddress = (text: string): boolean => {
  const isIp = (part: string) => /^\d{1,3}(\.\d{1,3}){3}$/.test(part) && part.split('.').every((byte) => Number(byte) < 256);
  const [address, mask, ...rest] = text.trim().split('/');
  return rest.length === 0 && isIp(address) && (mask === undefined || isIp(mask) || (/^\d+$/.test(mask) && Number(mask) <= 32));
};

/** « Modifier l'étendue ». */
const ScopeDialog: React.FC<{ windowId: string; scope: FirewallScope; onSubmit: (scope: FirewallScope) => void; onClose: () => void }> = ({ windowId, scope, onSubmit, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall.scope' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [kind, setKind] = useState(scope.kind);
  const [addresses, setAddresses] = useState(scope.addresses);
  const [isWrong, setIsWrong] = useState(false);
  const option = (value: FirewallScope['kind']) => <Radio name="scope" label={t(value)} checked={kind === value} onChange={() => setKind(value)} />;
  return (
    <PageDialog
      windowId={windowId}
      title={t('title')}
      size={[422, 263]}
      ok={[260, 234]}
      cancel={[340, 234]}
      onSubmit={() => {
        if (kind === 'custom' && !addresses.split(',').every(isAddress)) {
          setIsWrong(true);
          return false;
        }
        onSubmit({ kind, addresses });
        return true;
      }}
      onClose={onClose}
    >
      <At box={[6, 6, 410, 67]}><p>{t('note')}</p><br /><p>{t('customNote')}</p></At>
      <At box={[34, 86, 380, 16]}>{option('any')}</At>
      <At box={[34, 119, 376, 16]}>{option('subnet')}</At>
      <At box={[34, 151, 376, 16]}>{option('custom')}</At>
      <At box={[54, 180, 324, 23]}><Input aria-label={t('custom')} disabled={kind !== 'custom'} value={addresses} onChange={({ target }) => setAddresses(target.value)} /></At>
      <At box={[54, 210, 340]}>{t('example')}</At>
      {isWrong && <MessageBox windowId={windowId} title={t('wrongTitle')} icon="warning" message={t('wrong')} confirmLabel={tDialog('ok')} onConfirm={() => setIsWrong(false)} />}
    </PageDialog>
  );
};

/** Ports ou programme de chaque exception de Windows. */
const PORTS: Record<FirewallProgram, string[]> = {
  remoteAssistance: ['sessmgr.exe'],
  remoteDesktop: ['TCP 3389'],
  upnp: ['UDP 1900', 'TCP 2869'],
  fileSharing: ['TCP 139', 'TCP 445', 'UDP 137', 'UDP 138'],
  messenger: ['msmsgs.exe'],
};

/** « Modifier un service » : les ports d'une exception de Windows, qu'on ne peut pas retirer. */
export const ServiceDialog: React.FC<{ windowId: string; program: FirewallProgram; onClose: () => void }> = ({ windowId, program, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const [closed, setClosed] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <PageDialog windowId={windowId} title={t('editService')} size={[340, 219]} ok={[178, 190]} cancel={[260, 190]} onSubmit={() => undefined} onClose={onClose}>
      <At box={[6, 6, 328, 41]}>{t('editServiceNote')}</At>
      <At box={[6, 63, 328, 116]}>
        <CheckList
          label={t(`program.${program}`)}
          items={PORTS[program].map((id) => ({ id, label: id, isChecked: !closed.includes(id) }))}
          selected={selected}
          onSelect={setSelected}
          onToggle={(id, isOpen) => setClosed(isOpen ? closed.filter((other) => other !== id) : [...closed, id])}
        />
      </At>
    </PageDialog>
  );
};
