import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { DeviceSheet } from '@/apps/Administration/components/DeviceSheet';
import type { UpdateDriverLaunchArgs } from '@/apps/Administration/devices/launchArgs';
import { BASIC_MODES, REFRESH_RATES, screenModes, UNSUPPORTED_RATES } from '@/common/screen/screenModes';
import { changeScreen, ScreenSettings } from '@/common/screen/screenStore';
import { useCurrentScreen } from '@/common/screen/useCurrentScreen';
import { browserSize } from '@/common/screen/virtualScreen';
import { useAppsStore } from '@/common/stores/appsStore';
import { DEVICES } from '@/common/stores/devicesStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import MonitorIcon from '@/assets/icons/display.svg';
import AdapterIcon from '@/assets/icons/device-display.svg';

const ADAPTER = [
  ['chip', 'GeForce 7800 GTX'],
  ['dac', 'Integrated RAMDAC'],
  ['memory', '256 MB'],
  ['string', 'GeForce 7800 GTX'],
  ['bios', 'Version 5.70.2.16.0'],
] as const;
/** Sans pilote, Windows ne sait rien de la carte. */
const BASIC_ADAPTER = [
  ['chip', '(VGA)'],
  ['dac', '(VGA)'],
  ['memory', '256 KB'],
  ['string', 'VgaSave'],
  ['bios', '(VGA)'],
] as const;

interface MonitorDialogProps {
  windowId: string;
  screen: ScreenSettings;
  onClose: () => void;
}

/** « Lister tous les modes » : chaque résolution, avec ses couleurs et ses fréquences. */
const ModesDialog: React.FC<{ windowId: string; rates: readonly number[]; onClose: () => void }> = ({ windowId, rates, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'monitorDialog' });
  const { isBasic, isWide } = useCurrentScreen();
  const [selected, setSelected] = useState<string | null>(null);
  const native = browserSize();
  const modes = isBasic
    ? BASIC_MODES.map((size) => ({ size, bits: 4 as const, refresh: 60 }))
    : screenModes(native, isWide).flatMap((size) => ([16, 32] as const).flatMap((bits) => rates.map((refresh) => ({ size, bits, refresh }))));
  const rows = modes.map(({ size, bits, refresh }, index) => ({
    id: String(index),
    cells: [t(`mode${bits}`, { ...(size ?? native), refresh: t('hertz', { value: refresh }) })],
  }));
  return (
    <PageDialog
      windowId={windowId}
      title={t('modes')}
      size={[338, 219]}
      ok={[168, 187]}
      cancel={[250, 187]}
      onSubmit={() => {
        const mode = selected === null ? undefined : modes[Number(selected)];
        if (mode && mode.bits !== 4) changeScreen({ size: mode.size, bits: mode.bits, refresh: mode.refresh });
        else if (mode?.size) changeScreen({ basicSize: mode.size });
      }}
      onClose={onClose}
    >
      <PageGroup box={[9, 11, 318, 159]} label={t('validModes')}>
        <At box={[15, 32, 306, 132]}>
          <DetailsList label={t('validModes')} columns={[{}]} rows={rows} selected={selected} onSelect={setSelected} />
        </At>
      </PageGroup>
    </PageDialog>
  );
};

/** « Avancé » de l'onglet « Paramètres » : la carte graphique et le moniteur. */
export const MonitorDialog: React.FC<MonitorDialogProps> = ({ windowId, screen, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'monitorDialog' });
  const { isBasic } = useCurrentScreen();
  const [refresh, setRefresh] = useState(isBasic ? 60 : screen.refresh);
  const [hidesUnsupported, setHidesUnsupported] = useState(screen.hidesUnsupported);
  const [dialog, setDialog] = useState<'modes' | 'gpu' | 'monitor' | null>(null);
  const rates = isBasic ? [60] : hidesUnsupported ? REFRESH_RATES : [...REFRESH_RATES, ...UNSUPPORTED_RATES];
  const device = DEVICES.find(({ id }) => id === dialog);
  const close = () => setDialog(null);

  return (
    <>
      <SheetDialog
        windowId={windowId}
        title={t(isBasic ? 'basicTitle' : 'title')}
        width={402}
        panelHeight={344}
        hasChanges={!isBasic && (refresh !== screen.refresh || hidesUnsupported !== screen.hidesUnsupported)}
        onApply={() => changeScreen({ refresh, hidesUnsupported })}
        onClose={onClose}
        tabs={[
          {
            label: t('adapter'),
            content: (
              <DialogPage size={[396, 341]}>
                <PageGroup box={[10, 5, 374, 81]} label={t('adapterType')}>
                  <At box={[18, 20, 32, 32]}><img src={AdapterIcon} alt="" width={32} height={32} /></At>
                  <At box={[60, 28, 285]}>{isBasic ? t('basicAdapter') : 'NVIDIA GeForce 7800 GTX'}</At>
                  <At box={[248, 54, 126, 23]}><Button onClick={() => setDialog('gpu')}>{t('properties')}</Button></At>
                </PageGroup>
                <PageGroup box={[10, 91, 374, 122]} label={t('adapterInfo')}>
                  {(isBasic ? BASIC_ADAPTER : ADAPTER).map(([key, value], index) => (
                    <React.Fragment key={key}>
                      <At box={[20, 110 + Math.round(index * 19.5), 118]}>{t(key)}</At>
                      <At box={[138, 110 + Math.round(index * 19.5), 240]}>{value}</At>
                    </React.Fragment>
                  ))}
                </PageGroup>
                <At box={[10, 312, 140, 23]}><Button onClick={() => setDialog('modes')}>{t('listModes')}</Button></At>
              </DialogPage>
            ),
          },
          {
            label: t('monitor'),
            content: (
              <DialogPage size={[396, 341]}>
                <PageGroup box={[10, 5, 374, 89]} label={t('monitorType')}>
                  <At box={[20, 20, 32, 32]}><img src={MonitorIcon} alt="" width={32} height={32} /></At>
                  <At box={[60, 28, 285]}>{t(isBasic ? 'defaultMonitor' : 'plugAndPlay')}</At>
                  <At box={[260, 62, 112, 23]}><Button onClick={() => setDialog('monitor')}>{t('properties')}</Button></At>
                </PageGroup>
                <PageGroup box={[10, 102, 374, 171]} label={t('monitorSettings')}>
                  <At box={[20, 127, 300]}>{t('refreshRate')}</At>
                  <At box={[32, 146, 322]}>
                    <Select aria-label={t('refreshRate')} value={refresh} onChange={({ target }) => setRefresh(Number(target.value))}>
                      {rates.map((rate) => <option key={rate} value={rate}>{t('hertz', { value: rate })}</option>)}
                    </Select>
                  </At>
                  <At box={[20, 180, 350]}>
                    <Checkbox
                      label={t('hide')}
                      checked={hidesUnsupported}
                      disabled={isBasic}
                      onChange={({ target }) => {
                        setHidesUnsupported(target.checked);
                        if (target.checked && !(REFRESH_RATES as readonly number[]).includes(refresh)) setRefresh(60);
                      }}
                    />
                  </At>
                  <At box={[20, 206, 350]}>{t('hideWarning')}</At>
                </PageGroup>
              </DialogPage>
            ),
          },
        ]}
      />
      {dialog === 'modes' && <ModesDialog windowId={windowId} rates={rates} onClose={close} />}
      {device && (
        <DeviceSheet
          windowId={windowId}
          device={device}
          onUpdate={() => void useAppsStore.getState().launchApp('newdev.dll', { device: device.id } satisfies UpdateDriverLaunchArgs)}
          onRemoved={close}
          onClose={close}
        />
      )}
    </>
  );
};
