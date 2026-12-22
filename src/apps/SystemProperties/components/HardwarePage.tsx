import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import { WEB_SITES } from '@/common/constants/webSites';
import { useAppsStore } from '@/common/stores/appsStore';
import { SystemSettings, useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup, PageLink } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import DevicesIcon from '@/assets/icons/device-manager.svg';
import ProfilesIcon from '@/assets/panels/system-profiles.png';
import DriversIcon from '@/assets/panels/drivers.png';

/** Onglet « Matériel ». */
export const HardwarePage: React.FC<{ windowId: string }> = ({ windowId }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'devices' });
  const [dialog, setDialog] = useState<'signing' | 'profiles' | null>(null);
  const close = () => setDialog(null);
  return (
    <DialogPage size={[384, 380]}>
      <PageGroup box={[10, 20, 363, 114]} label={t('manager')}>
        <At box={[21, 39, 32, 32]}><img src={DevicesIcon} alt="" width={32} height={32} /></At>
        <At box={[68, 39, 296, 52]}>{t('managerNote')}</At>
        <At box={[208, 99, 156, 23]}><Button onClick={() => void useAppsStore.getState().launchApp('devmgmt.msc')}>{t('manager')}</Button></At>
      </PageGroup>
      <PageGroup box={[10, 141, 363, 120]} label={t('drivers')}>
        <At box={[21, 161, 32, 32]}><img src={DriversIcon} alt="" /></At>
        <At box={[68, 161, 292, 52]}>{t('driversNote')}</At>
        <At box={[62, 226, 147, 23]}><Button onClick={() => setDialog('signing')}>{t('signing')}</Button></At>
        <At box={[214, 226, 147, 23]}><Button onClick={() => openPath(WEB_SITES.windowsUpdate)}>Windows Update</Button></At>
      </PageGroup>
      <PageGroup box={[10, 268, 363, 101]} label={t('profiles')}>
        <At box={[21, 288, 32, 32]}><img src={ProfilesIcon} alt="" /></At>
        <At box={[68, 288, 292, 41]}>{t('profilesNote')}</At>
        <At box={[216, 335, 147, 23]}><Button onClick={() => setDialog('profiles')}>{t('profiles')}</Button></At>
      </PageGroup>
      {dialog === 'signing' && <SigningDialog windowId={windowId} onClose={close} />}
      {dialog === 'profiles' && <ProfilesDialog windowId={windowId} onClose={close} />}
    </DialogPage>
  );
};

/** « Options de signature du pilote ». */
const SigningDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'signing' });
  const { settings, change } = useSystemSettingsStore();
  const [mode, setMode] = useState(settings.driverSigning);
  const [isDefault, setIsDefault] = useState(settings.isSigningDefault);
  const option = (value: SystemSettings['driverSigning']) => (
    <Radio name="signing" label={t(value)} checked={mode === value} onChange={() => setMode(value)} />
  );
  return (
    <PageDialog
      windowId={windowId}
      title={t('title')}
      size={[352, 328]}
      ok={[186, 292]}
      cancel={[267, 292]}
      onSubmit={() => change({ driverSigning: mode, isSigningDefault: isDefault })}
      onClose={onClose}
    >
      <At box={[10, 8, 332, 62]}>
        {t('note')} (<PageLink onClick={() => openHelp('hardware')}>{t('more')}</PageLink>.)
      </At>
      <PageGroup box={[10, 81, 332, 122]} label={t('question')}>
        <At box={[26, 106, 308, 36]}>{option('ignore')}</At>
        <At box={[26, 148, 308, 18]}>{option('warn')}</At>
        <At box={[26, 177, 308, 18]}>{option('block')}</At>
      </PageGroup>
      <PageGroup box={[10, 226, 332, 50]} label={t('admin')}>
        <At box={[26, 247, 308, 18]}><Checkbox label={t('isDefault')} checked={isDefault} onChange={({ target }) => setIsDefault(target.checked)} /></At>
      </PageGroup>
    </PageDialog>
  );
};

/** « Profils matériels » : le profil actuel et ses copies. */
const ProfilesDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'profile' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { settings, change } = useSystemSettingsStore();
  const [profiles, setProfiles] = useState(() => (settings.hardwareProfiles.length > 0 ? settings.hardwareProfiles : [t('first')]));
  const [selected, setSelected] = useState(0);
  const [waits, setWaits] = useState(settings.waitsForProfile);
  const [delay, setDelay] = useState(settings.profileDelay);
  const [naming, setNaming] = useState<'copy' | 'rename' | null>(null);
  const [message, setMessage] = useState<'delete' | 'taken' | null>(null);
  const setSeconds = (seconds: number) => setDelay(Math.min(500, Math.max(0, Math.round(seconds) || 0)));

  return (
    <PageDialog
      windowId={windowId}
      title={t('title')}
      size={[381, 380]}
      ok={[214, 346]}
      cancel={[296, 346]}
      onSubmit={() => change({ hardwareProfiles: profiles, waitsForProfile: waits, profileDelay: delay })}
      onClose={onClose}
    >
      <At box={[12, 18, 32, 32]}><img src={ProfilesIcon} alt="" /></At>
      <At box={[69, 18, 290, 41]}>{t('note')}</At>
      <At box={[12, 67, 300]}>{t('available')}</At>
      <At box={[12, 84, 322, 84]}>
        <DetailsList
          label={t('available')}
          columns={[{}]}
          rows={profiles.map((name, index) => ({ id: String(index), cells: [index === 0 ? `${name} ${t('current')}` : name] }))}
          selected={String(selected)}
          onSelect={(id) => setSelected(Number(id))}
        />
      </At>
      <At box={[12, 172, 75, 23]}><Button disabled>{t('properties')}</Button></At>
      <At box={[94, 172, 75, 23]}><Button onClick={() => setNaming('copy')}>{t('copy')}</Button></At>
      <At box={[177, 172, 75, 23]}><Button onClick={() => setNaming('rename')}>{t('rename')}</Button></At>
      <At box={[260, 172, 75, 23]}><Button disabled={selected === 0} onClick={() => setMessage('delete')}>{t('delete')}</Button></At>
      <PageGroup box={[10, 211, 360, 122]} label={t('choice')}>
        <At box={[21, 231, 315]}>{t('atStartup')}</At>
        <At box={[21, 257, 328, 16]}><Radio name="profile" label={t('wait')} checked={waits} onChange={() => setWaits(true)} /></At>
        <At box={[21, 281, 340, 16]}><Radio name="profile" label={t('takeFirst')} checked={!waits} onChange={() => setWaits(false)} /></At>
        <At box={[38, 301, 40, 20]}><Input aria-label={t('seconds')} disabled={waits} value={String(delay)} onChange={({ target }) => setSeconds(Number(target.value))} /></At>
        <At box={[79, 301, 16, 20]}><Spinner label={t('seconds')} onStep={(step) => !waits && setSeconds(delay + step)} /></At>
        <At box={[98, 304, 60]}>{t('seconds')}</At>
      </PageGroup>
      {naming && (
        <ProfileNameDialog
          windowId={windowId}
          title={t(naming === 'copy' ? 'copyTitle' : 'renameTitle')}
          from={profiles[selected]}
          initial={naming === 'copy' ? t('numbered', { number: profiles.length + 1 }) : profiles[selected]}
          onClose={() => setNaming(null)}
          onSubmit={(name) => {
            const isTaken = profiles.some((other, index) => other === name && (naming === 'copy' || index !== selected));
            if (isTaken) setMessage('taken');
            else if (naming === 'copy') setProfiles([...profiles, name]);
            else setProfiles(profiles.map((other, index) => (index === selected ? name : other)));
            return !isTaken;
          }}
        />
      )}
      {message === 'taken' && <MessageBox windowId={windowId} title={t('title')} icon="error" message={t('taken')} confirmLabel={tDialog('ok')} onConfirm={() => setMessage(null)} />}
      {message === 'delete' && (
        <MessageBox
          windowId={windowId}
          title={t('deleteTitle')}
          icon="question"
          message={t('deleteText', { name: profiles[selected] })}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            setProfiles(profiles.filter((_, index) => index !== selected));
            setSelected(0);
            setMessage(null);
          }}
          cancelLabel={tDialog('no')}
          onCancel={() => setMessage(null)}
        />
      )}
    </PageDialog>
  );
};

interface ProfileNameDialogProps {
  windowId: string;
  title: string;
  from: string;
  initial: string;
  onSubmit: (name: string) => boolean;
  onClose: () => void;
}

/** « Copier le profil » et « Renommer le profil ». */
const ProfileNameDialog: React.FC<ProfileNameDialogProps> = ({ windowId, title, from, initial, onSubmit, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'profile' });
  const [name, setName] = useState(initial);
  return (
    <PageDialog windowId={windowId} title={title} size={[384, 84]} ok={[297, 10]} cancel={[297, 39]} isValid={name.trim() !== ''} onSubmit={() => onSubmit(name.trim())} onClose={onClose}>
      <At box={[8, 16, 34]}>{t('from')}</At>
      <At box={[45, 16, 245]}>{from}</At>
      <At box={[8, 49, 36]}>{t('to')}</At>
      <At box={[45, 46, 242, 20]}><Input aria-label={t('to')} value={name} maxLength={60} onChange={({ target }) => setName(target.value)} /></At>
    </PageDialog>
  );
};
