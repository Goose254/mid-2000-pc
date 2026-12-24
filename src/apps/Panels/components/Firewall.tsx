import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { FIREWALL_DEFAULTS, FirewallProgram, FirewallSettings, useSecurityStore } from '@/common/stores/securityStore';
import { tried } from '@/common/tips/triedStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { CheckList } from '@/components/organisms/DialogPage/lists';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import ConnectionIcon from '@/assets/icons/lan.svg';
import FirewallIcon from '@/assets/panels/firewall.png';
import OnIcon from '@/assets/icons/shield-green.svg';
import OffIcon from '@/assets/icons/shield-red.svg';
import { ConnectionDialog, IcmpDialog, LogDialog } from './FirewallAdvanced';
import { PortDialog, ProgramDialog, ServiceDialog } from './FirewallExceptions';

export interface FirewallPageProps {
  windowId: string;
  settings: FirewallSettings;
  onEdit: (changes: Partial<FirewallSettings>) => void;
}

/** « Pare-feu Windows » (`firewall.cpl`). */
export const FirewallMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useSecurityStore);
  const page = { windowId, settings: draft, onEdit: edit };
  const submit = () => {
    apply();
    if (!draft.isFirewallOn) tried('couper-le-pare-feu');
  };
  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={submit}
      tabs={[
        { label: t('general'), content: <GeneralPage {...page} /> },
        { label: t('exceptions'), content: <ExceptionsPage {...page} /> },
        { label: t('advanced'), content: <AdvancedPage {...page} /> },
      ]}
    />
  );
};

/** Onglet « Général ». */
const GeneralPage: React.FC<FirewallPageProps> = ({ settings, onEdit }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  return (
    <DialogPage size={[465, 414]}>
      <At box={[10, 11, 32, 32]}><img src={FirewallIcon} alt="" width={32} height={32} /></At>
      <At box={[51, 20, 405]}><strong>{t(settings.isFirewallOn ? 'isHelping' : 'isExposed')}</strong></At>
      <At box={[10, 55, 444, 39]}>{t('note')}</At>
      <At box={[10, 106, 32, 32]}><img src={OnIcon} alt="" width={32} height={32} /></At>
      <At box={[51, 114, 346, 16]}><Radio name="firewall" label={<strong>{t('on')}</strong>} checked={settings.isFirewallOn} onChange={() => onEdit({ isFirewallOn: true })} /></At>
      <At box={[66, 140, 384, 36]}>{t('onNote')}</At>
      <At box={[66, 188, 332, 16]}>
        <Checkbox label={t('blockAll')} disabled={!settings.isFirewallOn} checked={settings.blocksAll} onChange={({ target }) => onEdit({ blocksAll: target.checked })} />
      </At>
      <At box={[84, 214, 364, 65]}>{t('blockAllNote')}</At>
      <At box={[10, 278, 32, 32]}><img src={OffIcon} alt="" width={32} height={32} /></At>
      <At box={[51, 286, 346, 16]}><Radio name="firewall" label={<strong>{t('off')}</strong>} checked={!settings.isFirewallOn} onChange={() => onEdit({ isFirewallOn: false })} /></At>
      <At box={[66, 312, 388, 39]}>{t('offNote')}</At>
      <At box={[10, 392, 438]}><PageLink onClick={() => openHelp('firewall')}>{t('more')}</PageLink></At>
    </DialogPage>
  );
};

type ExceptionDialog = { kind: 'program' | 'port'; id: string | null } | { kind: 'service'; id: FirewallProgram } | { kind: 'delete'; id: string };

/** Onglet « Exceptions » : les programmes de Windows, puis ceux qu'on a ajoutés. */
const ExceptionsPage: React.FC<FirewallPageProps> = ({ windowId, settings, onEdit }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [selected, setSelected] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ExceptionDialog | null>(null);
  const { added, exceptions } = settings;
  const chosen = added.find(({ id }) => id === selected);
  const items = [
    ...(Object.keys(exceptions) as FirewallProgram[]).map((id) => ({ id: id as string, label: t(`program.${id}`), isChecked: exceptions[id] })),
    ...added.map(({ id, name, isOn }) => ({ id, label: name, isChecked: isOn })),
  ].sort((a, b) => a.label.localeCompare(b.label));
  const note = !settings.isFirewallOn ? 'exceptionsOff' : settings.blocksAll ? 'exceptionsBlocked' : 'exceptionsNote';
  const close = () => setDialog(null);
  const editing = dialog && added.find(({ id }) => id === dialog.id);

  return (
    <DialogPage size={[465, 414]}>
      <At box={[10, 11, 442, 55]}>{t(note)}</At>
      <At box={[10, 78, 441]}>{t('programs')}</At>
      <At box={[10, 96, 436, 205]}>
        <CheckList
          label={t('programs')}
          items={items}
          disabled={!settings.isFirewallOn || settings.blocksAll}
          selected={selected}
          onSelect={setSelected}
          onToggle={(id, isOn) =>
            onEdit(id in exceptions ? { exceptions: { ...exceptions, [id]: isOn } } : { added: added.map((item) => (item.id === id ? { ...item, isOn } : item)) })
          }
        />
      </At>
      <At box={[12, 310, 132, 23]}><Button onClick={() => setDialog({ kind: 'program', id: null })}>{t('addProgram')}</Button></At>
      <At box={[150, 310, 102, 23]}><Button onClick={() => setDialog({ kind: 'port', id: null })}>{t('addPort')}</Button></At>
      <At box={[258, 310, 88, 23]}>
        <Button
          disabled={selected === null}
          onClick={() => {
            if (chosen) setDialog({ kind: chosen.path === undefined ? 'port' : 'program', id: chosen.id });
            else if (selected) setDialog({ kind: 'service', id: selected as FirewallProgram });
          }}
        >
          {t('change')}
        </Button>
      </At>
      <At box={[358, 310, 88, 23]}><Button disabled={!chosen} onClick={() => chosen && setDialog({ kind: 'delete', id: chosen.id })}>{t('delete')}</Button></At>
      <At box={[10, 353, 430, 16]}><Checkbox label={t('notify')} checked={settings.notifiesBlocks} onChange={({ target }) => onEdit({ notifiesBlocks: target.checked })} /></At>
      <At box={[10, 392, 444]}><PageLink onClick={() => openHelp('firewall')}>{t('risks')}</PageLink></At>

      {dialog?.kind === 'program' && <ProgramDialog windowId={windowId} settings={settings} exception={editing || undefined} onEdit={onEdit} onClose={close} />}
      {dialog?.kind === 'port' && <PortDialog windowId={windowId} settings={settings} exception={editing || undefined} onEdit={onEdit} onClose={close} />}
      {dialog?.kind === 'service' && <ServiceDialog windowId={windowId} program={dialog.id} onClose={close} />}
      {dialog?.kind === 'delete' && editing && (
        <MessageBox
          windowId={windowId}
          title={t(editing.path === undefined ? 'deletePortTitle' : 'deleteProgramTitle')}
          icon="question"
          message={t(editing.path === undefined ? 'deletePort' : 'deleteProgram', { name: editing.name, protocol: editing.protocol, port: editing.port })}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            onEdit({ added: added.filter(({ id }) => id !== editing.id) });
            setSelected(null);
            close();
          }}
          cancelLabel={tDialog('no')}
          onCancel={close}
        />
      )}
    </DialogPage>
  );
};

/** Onglet « Avancé » : quatre cadres, chacun son bouton. */
const AdvancedPage: React.FC<FirewallPageProps> = ({ windowId, settings, onEdit }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [dialog, setDialog] = useState<'connection' | 'log' | 'icmp' | 'defaults' | null>(null);
  const props = { windowId, settings, onEdit, onClose: () => setDialog(null) };
  const button = (kind: NonNullable<typeof dialog>, group: string) => (
    <Button aria-label={`${t('settings')} ${group}`} onClick={() => setDialog(kind)}>{t('settings')}</Button>
  );
  return (
    <DialogPage size={[465, 414]}>
      <PageGroup box={[10, 6, 441, 153]} label={t('connections')}>
        <At box={[21, 26, 416, 39]}>{t('connectionsNote')}</At>
        <At box={[21, 76, 270, 76]}>
          <CheckList
            label={t('connections')}
            items={[{ id: 'lan', label: t('lan'), icon: ConnectionIcon, isChecked: settings.protectsLan }]}
            disabled={!settings.isFirewallOn}
            selected="lan"
            onToggle={(_, protectsLan) => onEdit({ protectsLan })}
          />
        </At>
        <At box={[363, 76, 76, 23]}>{button('connection', t('connections'))}</At>
      </PageGroup>
      <PageGroup box={[10, 166, 441, 70]} label={t('log')}>
        <At box={[21, 185, 312, 39]}>{t('logNote')}</At>
        <At box={[363, 185, 76, 23]}>{button('log', t('log'))}</At>
      </PageGroup>
      <PageGroup box={[10, 242, 441, 84]} label="ICMP">
        <At box={[21, 262, 312, 52]}>{t('icmpNote')}</At>
        <At box={[363, 262, 76, 23]}>{button('icmp', 'ICMP')}</At>
      </PageGroup>
      <PageGroup box={[10, 333, 441, 70]} label={t('defaults')}>
        <At box={[21, 353, 312, 39]}>{t('defaultsNote')}</At>
        <At box={[363, 353, 76, 23]}><Button onClick={() => setDialog('defaults')}>{t('restore')}</Button></At>
      </PageGroup>
      {dialog === 'connection' && <ConnectionDialog {...props} />}
      {dialog === 'log' && <LogDialog {...props} />}
      {dialog === 'icmp' && <IcmpDialog {...props} />}
      {dialog === 'defaults' && (
        <MessageBox
          windowId={windowId}
          title={t('defaultsTitle')}
          icon="warning"
          message={t('defaultsText')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            onEdit(FIREWALL_DEFAULTS);
            setDialog(null);
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setDialog(null)}
        />
      )}
    </DialogPage>
  );
};
