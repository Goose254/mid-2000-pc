import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FIREWALL_SERVICES, FirewallService, FirewallSettings, ICMP_REQUESTS, IcmpRequest } from '@/common/stores/securityStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { CheckList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';

interface AdvancedDialogProps {
  windowId: string;
  settings: FirewallSettings;
  onEdit: (changes: Partial<FirewallSettings>) => void;
  onClose: () => void;
}

const toggled = <T,>(list: T[], item: T, isOn: boolean): T[] => (isOn ? [...list, item] : list.filter((other) => other !== item));
const isSame = <T,>(a: T[], b: T[]): boolean => a.length === b.length && a.every((item) => b.includes(item));

/** Liste des demandes ICMP et description de celle qui est choisie. */
const IcmpList: React.FC<{ chosen: IcmpRequest[]; onChange: (chosen: IcmpRequest[]) => void }> = ({ chosen, onChange }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const [selected, setSelected] = useState<IcmpRequest>(ICMP_REQUESTS[0]);
  return (
    <>
      <At box={[10, 11, 320, 65]}>{t('icmpQuestion')}</At>
      <At box={[10, 78, 320, 164]}>
        <CheckList
          label="ICMP"
          items={ICMP_REQUESTS.map((id) => ({ id, label: t(`icmp.${id}`), isChecked: chosen.includes(id) }))}
          selected={selected}
          onSelect={(id) => setSelected(id as IcmpRequest)}
          onToggle={(id, isOn) => onChange(toggled(chosen, id as IcmpRequest, isOn))}
        />
      </At>
      <PageGroup box={[10, 254, 320, 92]} label={t('description')}>
        <At box={[21, 274, 298, 65]}>{t(`icmpText.${selected}`)}</At>
      </PageGroup>
    </>
  );
};

/** « Paramètres ICMP ». */
export const IcmpDialog: React.FC<AdvancedDialogProps> = ({ windowId, settings, onEdit, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const [icmp, setIcmp] = useState(settings.icmp);
  return (
    <PageDialog windowId={windowId} title={t('icmpTitle')} size={[340, 401]} ok={[174, 372]} cancel={[255, 372]} onSubmit={() => onEdit({ icmp })} onClose={onClose}>
      <IcmpList chosen={icmp} onChange={setIcmp} />
    </PageDialog>
  );
};

/** « Paramètres du journal ». */
export const LogDialog: React.FC<AdvancedDialogProps> = ({ windowId, settings, onEdit, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [logsDropped, setLogsDropped] = useState(settings.logsDropped);
  const [logsConnections, setLogsConnections] = useState(settings.logsConnections);
  const [logPath, setLogPath] = useState(settings.logPath);
  const [size, setSize] = useState(String(settings.logSize));
  const [open, setOpen] = useState<'save' | 'error' | null>(null);
  return (
    <PageDialog
      windowId={windowId}
      title={t('logTitle')}
      size={[340, 294]}
      ok={[174, 265]}
      cancel={[255, 265]}
      isValid={logPath.trim() !== ''}
      onSubmit={() => {
        const logSize = Number(size);
        if (!(logSize >= 1 && logSize <= 32767)) {
          setOpen('error');
          return false;
        }
        onEdit({ logsDropped, logsConnections, logPath: logPath.trim(), logSize });
        return true;
      }}
      onClose={onClose}
    >
      <PageGroup box={[10, 11, 320, 76]} label={t('logOptions')}>
        <At box={[21, 36, 298, 16]}><Checkbox label={t('logDropped')} checked={logsDropped} onChange={({ target }) => setLogsDropped(target.checked)} /></At>
        <At box={[21, 58, 298, 16]}><Checkbox label={t('logConnections')} checked={logsConnections} onChange={({ target }) => setLogsConnections(target.checked)} /></At>
      </PageGroup>
      <PageGroup box={[10, 101, 320, 148]} label={t('logFile')}>
        <At box={[21, 127, 298]}>{t('name')}</At>
        <At box={[21, 146, 192, 23]}><Input aria-label={t('name')} value={logPath} onChange={({ target }) => setLogPath(target.value)} /></At>
        <At box={[217, 146, 107, 23]}><Button onClick={() => setOpen('save')}>{t('saveAs')}</Button></At>
        <At box={[21, 193, 110]}>{t('logSize')}</At>
        <At box={[132, 188, 75, 23]}><Input aria-label={t('logSize')} value={size} maxLength={5} onChange={({ target }) => setSize(target.value.replace(/\D/g, ''))} /></At>
      </PageGroup>
      {open === 'save' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName="pfirewall.log"
          initialDirectory="C:\WINDOWS"
          filters={[{ label: t('logFiles'), extensions: ['log'] }]}
          onSelect={(path) => {
            setLogPath(path);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'error' && <MessageBox windowId={windowId} title={t('badSizeTitle')} icon="warning" message={t('badSize')} confirmLabel={tDialog('ok')} onConfirm={() => setOpen(null)} />}
    </PageDialog>
  );
};

/** « Paramètres avancés » d'une connexion : services ouverts à Internet et ICMP. */
export const ConnectionDialog: React.FC<AdvancedDialogProps> = ({ windowId, settings, onEdit, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const [services, setServices] = useState(settings.services);
  const [icmp, setIcmp] = useState(settings.icmp);
  const [selected, setSelected] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <SheetDialog
        windowId={windowId}
        title={t('connectionTitle')}
        width={343}
        panelHeight={352}
        hasChanges={!isSame(services, settings.services) || !isSame(icmp, settings.icmp)}
        onApply={() => onEdit({ services, icmp })}
        onClose={onClose}
        tabs={[
          {
            label: t('services'),
            content: (
              <DialogPage size={[340, 349]}>
                <At box={[10, 6, 320, 26]}>{t('servicesNote')}</At>
                <At box={[10, 42, 300]}>{t('serviceList')}</At>
                <At box={[10, 62, 320, 252]}>
                  <CheckList
                    label={t('serviceList')}
                    items={(Object.keys(FIREWALL_SERVICES) as FirewallService[]).map((id) => ({ id, label: t(`service.${id}`), isChecked: services.includes(id) }))}
                    selected={selected}
                    onSelect={setSelected}
                    onToggle={(id, isOn) => setServices(toggled(services, id as FirewallService, isOn))}
                  />
                </At>
                <At box={[10, 322, 100, 23]}><Button disabled>{t('add')}</Button></At>
                <At box={[120, 322, 100, 23]}><Button disabled={selected === null} onClick={() => setIsOpen(true)}>{t('change')}</Button></At>
                <At box={[230, 322, 100, 23]}><Button disabled>{t('delete')}</Button></At>
              </DialogPage>
            ),
          },
          { label: 'ICMP', content: <DialogPage size={[340, 349]}><IcmpList chosen={icmp} onChange={setIcmp} /></DialogPage> },
        ]}
      />
      {isOpen && selected && <ServiceSettingsDialog windowId={windowId} service={selected as FirewallService} onClose={() => setIsOpen(false)} />}
    </>
  );
};

/** « Paramètres de service » : les services de Windows ne se modifient pas. */
const ServiceSettingsDialog: React.FC<{ windowId: string; service: FirewallService; onClose: () => void }> = ({ windowId, service, onClose }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'firewall' });
  const port = String(FIREWALL_SERVICES[service]);
  return (
    <PageDialog windowId={windowId} title={t('serviceTitle')} size={[326, 266]} ok={[158, 232]} cancel={[240, 232]} onSubmit={() => undefined} onClose={onClose}>
      <At box={[10, 11, 304]}>{t('serviceName')}</At>
      <At box={[10, 28, 304, 23]}><Input aria-label={t('serviceName')} disabled value={t(`service.${service}`)} /></At>
      <At box={[10, 60, 300, 26]}>{t('serviceHost')}</At>
      <At box={[10, 89, 304, 23]}><Input aria-label={t('serviceHost')} disabled value="127.0.0.1" /></At>
      <At box={[10, 138, 300]}>{t('externalPort')}</At>
      <At box={[10, 154, 170, 23]}><Input aria-label={t('externalPort')} disabled value={port} /></At>
      <At box={[192, 158, 100]}>TCP</At>
      <At box={[10, 179, 304]}>{t('internalPort')}</At>
      <At box={[10, 195, 170, 23]}><Input aria-label={t('internalPort')} disabled value={port} /></At>
    </PageDialog>
  );
};
