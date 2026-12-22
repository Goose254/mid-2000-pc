import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dxDiag.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { Tree } from '@/apps/SystemTools/components/Tree';
import { useAppsStore } from '@/common/stores/appsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { DLS_PATH, type Machine, VERSION } from '../machine';
import { type Acceleration as AccelerationId, isAccelerated, useDxDiagStore } from '../settings';
import { Acceleration, Fields, Notes } from './parts';

const PAGE: [number, number] = [696, 419];
/** Interrogés tour à tour pendant la collecte. */
const COMPONENTS = ['DirectDraw', 'Direct3D', 'DirectSound', 'DirectMusic', 'DirectInput', 'DirectPlay'];
type PageProps = { machine: Machine; note: string };
type Toggle = (id: AccelerationId) => void;

/** « Système ». La collecte montre sa barre avant la version de l'outil. */
export const SystemPage: React.FC<{ machine: Machine; progress: number | null; onToggleWhql: (isOn: boolean) => void }> = ({ machine: { system }, progress, onToggleWhql }) => {
  const { t } = useTranslation('DxDiag');
  const checksWhql = useDxDiagStore((state) => state.settings.checksWhql);
  const rows = ([['date', 136], ['computer', 156], ['os', 176], ['language', 195], ['maker', 214], ['model', 234], ['bios', 254], ['processor', 273], ['memory', 292], ['pageFile', 312], ['directx', 332]] as const)
    .map(([key, y]) => ({ label: t(`system.${key}`), value: system[key], y }));
  return (
    <DialogPage size={PAGE}>
      <At box={[10, 11, 675, 39]}>{t('system.intro')}</At>
      <At box={[10, 50, 675, 39]}>{t('system.know')}</At>
      <At box={[10, 89, 675, 23]}>{t('system.more')}</At>
      <PageGroup box={[10, 112, 675, 281]} label={t('system.group')}>
        <Fields rows={rows} label={[21, 243]} value={[270, 404]} />
        <At box={[21, 366, 549, 16]}>
          <Checkbox label={t('system.whql')} checked={checksWhql ?? false} onChange={({ target }) => onToggleWhql(target.checked)} />
        </At>
      </PageGroup>
      {progress !== null && (
        <At box={[10, 400, 100, 13]}>
          <div className={styles.progress} role="progressbar" aria-valuenow={Math.round(progress * 100)}>
            <div style={{ width: `${progress * 100}%` }} />
          </div>
        </At>
      )}
      <At box={[122, 400, 562, 13]}>
        {progress === null ? t('version', { version: VERSION, edition: t('edition') }) : t('collect', { name: COMPONENTS[Math.floor(progress * COMPONENTS.length)] })}
      </At>
    </DialogPage>
  );
};

/** « Fichiers DirectX » : ceux du CD. */
export const FilesPage: React.FC<PageProps> = ({ machine, note }) => {
  const { t } = useTranslation('DxDiag');
  const [selected, setSelected] = useState<string | null>(null);
  const columns = ([['name', 105], ['version', 105], ['attributes', 110], ['language', 85], ['date', 100], ['size', 110]] as const).map(([key, width]) => ({ label: t(`files.${key}`), width }));
  return (
    <DialogPage size={PAGE}>
      <At box={[10, 11, 676, 307]}>
        <DetailsList label={t('tab.files')} columns={columns} rows={machine.files} selected={selected} onSelect={setSelected} />
      </At>
      <Notes text={note} />
    </DialogPage>
  );
};

/** « Affichage » : la carte, son pilote et ses accélérations. */
export const DisplayPage: React.FC<PageProps & { onToggle: Toggle; onTest: (kind: 'draw' | 'direct3d') => void }> = ({ machine: { display, state }, note, onToggle, onTest }) => {
  const { t } = useTranslation('DxDiag');
  const disabled = useDxDiagStore((store) => store.settings.disabled);
  const isOn = (id: AccelerationId) => isAccelerated(id, disabled);
  const device = ([['name', 29], ['maker', 49], ['chip', 68], ['dac', 88], ['memory', 107], ['mode', 127], ['monitor', 146]] as const).map(([key, y]) => ({ label: t(`display.${key}`), value: display[key], y }));
  const driver = ([['driver', 29], ['version', 49], ['date', 68], ['whql', 88], ['miniVdd', 107], ['vdd', 127], ['ddi', 146]] as const).map(([key, y]) => ({ label: t(`display.${key}`), value: display[key], y }));
  return (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 10, 387, 184]} label={t('display.device')}>
        <Fields rows={device} label={[16, 144]} value={[166, 219]} />
      </PageGroup>
      <PageGroup box={[408, 10, 279, 185]} label={t('display.drivers')}>
        <Fields rows={driver} label={[414, 83]} value={[502, 177]} />
      </PageGroup>
      <PageGroup box={[10, 200, 676, 117]} label={t('display.features')}>
        <Acceleration y={219} label={t('display.directDraw')} labelBox={[16, 162]} state={state('draw')} isOn={isOn('draw')} onToggle={() => onToggle('draw')} />
        <Acceleration y={249} label={t('display.direct3d')} labelBox={[16, 162]} state={state('direct3d')} isOn={isOn('direct3d')} disabled={!isOn('draw')} onToggle={() => onToggle('direct3d')} />
        <Acceleration y={278} label={t('display.agp')} labelBox={[16, 162]} state={state('agp')} isOn={isOn('agp')} disabled={!isOn('draw')} onToggle={() => onToggle('agp')} />
        <At box={[418, 219, 160, 23]}>
          <Button onClick={() => onTest('draw')}>{t('display.testDraw')}</Button>
        </At>
        <At box={[418, 249, 160, 23]}>
          <Button disabled={!isOn('direct3d')} onClick={() => onTest('direct3d')}>
            {t('display.test3d')}
          </Button>
        </At>
      </PageGroup>
      <Notes text={note} />
    </DialogPage>
  );
};

/** « Son ». Sans carte active, il n'y a rien à tester. */
export const SoundPage: React.FC<PageProps & { onTest: () => void }> = ({ machine: { sound }, note, onTest }) => {
  const { t } = useTranslation('DxDiag');
  const { settings, change } = useDxDiagStore();
  const device = ([['name', 29], ['deviceId', 49], ['makerId', 68], ['productId', 88], ['type', 107], ['default', 127]] as const).map(([key, y]) => ({ label: t(`sound.${key}`), value: sound?.[key], y }));
  const driver = ([['driverName', 29], ['driverVersion', 49], ['driverDate', 68], ['whql', 88], ['otherFiles', 107], ['provider', 127]] as const).map(([key, y]) => ({ label: t(`sound.${key}`), value: sound?.[key], y }));
  const level = t(`sound.levels.${settings.soundLevel}`);
  return (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 10, 387, 184]} label={t('display.device')}>
        <Fields rows={device} label={[16, 120]} value={[142, 242]} />
      </PageGroup>
      <PageGroup box={[408, 10, 279, 185]} label={t('sound.driver')}>
        <Fields rows={driver} label={[414, 83]} value={[502, 177]} />
      </PageGroup>
      <PageGroup box={[10, 200, 676, 117]} label={t('display.features')}>
        <At box={[34, 247, 116, 32]}>{t('sound.level')}</At>
        <At box={[153, 233, 180, 13]}>{sound && level}</At>
        <At box={[156, 250, 106, 29]}>
          <input
            type="range"
            min={0}
            max={3}
            aria-label={t('sound.level')}
            aria-valuetext={level}
            disabled={!sound}
            value={settings.soundLevel}
            onChange={({ target }) => change({ soundLevel: Number(target.value) })}
          />
        </At>
        <At box={[418, 249, 160, 23]}>
          <Button disabled={!sound} onClick={onTest}>
            {t('sound.test')}
          </Button>
        </At>
      </PageGroup>
      <Notes text={note} />
    </DialogPage>
  );
};

/** « Musique » : on choisit dans la liste le port du test. */
export const MusicPage: React.FC<PageProps & { onToggle: Toggle; onTest: (port: string) => void }> = ({ machine: { ports, state }, note, onToggle, onTest }) => {
  const { t } = useTranslation('DxDiag');
  const disabled = useDxDiagStore((store) => store.settings.disabled);
  const [selected, setSelected] = useState<string | null>(null);
  const [port, setPort] = useState('synthesizer');
  const isOn = isAccelerated('music', disabled);
  const columns = ([['description', 250], ['type', 65], ['kernel', 75], ['inOut', 80], ['supportsDls', 100], ['external', 60], ['defaultPort', 85]] as const).map(([key, width]) => ({ label: t(`music.${key}`), width }));
  const chosen = ports.find(({ id }) => id === port) ?? ports[ports.length - 1];
  return (
    <DialogPage size={PAGE}>
      <At box={[10, 14, 168, 13]}>{t('music.dls')}</At>
      <At box={[184, 11, 502, 20]}>
        <input readOnly aria-label={t('music.dls')} className={styles.path} value={DLS_PATH} />
      </At>
      <PageGroup box={[10, 36, 676, 136]} label={t('music.ports')}>
        <At box={[20, 52, 658, 110]}>
          <DetailsList label={t('music.ports')} columns={columns} rows={ports} selected={selected} onSelect={setSelected} />
        </At>
      </PageGroup>
      <PageGroup box={[10, 179, 676, 138]} label={t('display.features')}>
        <At box={[20, 231, 164, 13]} className={styles.right}>
          {t('music.acceleration')}
        </At>
        <At box={[188, 231, 126, 13]}>{state('music')}</At>
        <At box={[183, 252, 75, 23]}>
          <Button onClick={() => onToggle('music')}>{t(isOn ? 'toggle.disable' : 'toggle.enable')}</Button>
        </At>
        <At box={[324, 198, 248, 13]}>{t('music.testWith')}</At>
        <At box={[324, 214, 350, 61]}>
          <DetailsList label={t('music.testWith')} columns={[{}]} rows={ports.map(({ id, name }) => ({ id, cells: [name] }))} selected={chosen.id} onSelect={setPort} />
        </At>
        <At box={[417, 281, 160, 23]}>
          <Button onClick={() => onTest(chosen.name)}>{t('music.test')}</Button>
        </At>
      </PageGroup>
      <Notes text={note} />
    </DialogPage>
  );
};

const BUSES = ['usb', 'ps2', 'gameport'] as const;

/** « Entrée » : périphériques de DirectInput, et ce dont ils dépendent. */
export const InputPage: React.FC<PageProps> = ({ machine: { inputs, related }, note }) => {
  const { t } = useTranslation('DxDiag');
  const [selected, setSelected] = useState<string | null>(null);
  const [node, setNode] = useState<string>('usb');
  const [open, setOpen] = useState<string[]>(['usb', 'ps2', ...related.map(({ matching }) => matching)]);
  const columns = ([['name', 170], ['state', 75], ['controller', 105], ['vendor', 105], ['product', 90], ['force', 170]] as const).map(([key, width]) => ({ label: t(`input.${key}`), width }));

  const detailsOf = (id: string): string[] => {
    const device = related.find(({ matching }) => matching === id);
    if (!device) return [];
    return [
      ...(device.vendor ? [t('input.ids', { vendor: device.vendor, product: device.product })] : []),
      t('input.matching', { id: device.matching }),
      t('input.service', { name: device.service }),
    ];
  };
  // Un détail se nomme « périphérique|rang ».
  const childrenOf = (id: string): string[] => ((BUSES as readonly string[]).includes(id) ? related.filter(({ bus }) => bus === id).map(({ matching }) => matching) : detailsOf(id).map((_, index) => `${id}|${index}`));
  const labelOf = (id: string): string => {
    const bus = BUSES.find((name) => name === id);
    if (bus) return t(`input.${bus}`);
    const [device, index] = id.split('|');
    return index === undefined ? (related.find(({ matching }) => matching === id)?.name ?? '') : detailsOf(device)[Number(index)];
  };
  return (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 11, 676, 145]} label={t('input.devices')}>
        <At box={[20, 28, 658, 115]}>
          <DetailsList label={t('input.devices')} columns={columns} rows={inputs} selected={selected} onSelect={setSelected} />
        </At>
      </PageGroup>
      <PageGroup box={[10, 162, 676, 154]} label={t('input.related')}>
        <At box={[20, 179, 658, 127]}>
          <div className={styles.tree}>
            <Tree
              nodes={[...BUSES]}
              childrenOf={childrenOf}
              labelOf={labelOf}
              iconOf={() => ''}
              open={open}
              selected={node}
              onSelect={setNode}
              onToggle={(id) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id])}
            />
          </div>
        </At>
      </PageGroup>
      <Notes text={note} />
    </DialogPage>
  );
};

/** « Réseau » : fournisseurs de DirectPlay ; aucun jeu du site ne s'y déclare. */
export const NetworkPage: React.FC<PageProps & { onTest: () => void; onVoice: () => void }> = ({ machine: { providers }, note, onTest, onVoice }) => {
  const { t } = useTranslation('DxDiag');
  const [selected, setSelected] = useState<string | null>(null);
  const columns = ([['name', 300], ['registry', 90], ['file', 130], ['version', 130]] as const).map(([key, width]) => ({ label: t(`network.${key}`), width }));
  return (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 11, 676, 120]} label={t('network.providers')}>
        <At box={[20, 28, 658, 91]}>
          <DetailsList label={t('network.providers')} columns={columns} rows={providers} selected={selected} onSelect={setSelected} />
        </At>
      </PageGroup>
      <PageGroup box={[10, 138, 676, 114]} label={t('network.applications')}>
        <At box={[20, 154, 658, 86]}>
          <DetailsList label={t('network.applications')} columns={columns} rows={[]} selected={null} onSelect={() => undefined} />
        </At>
      </PageGroup>
      <PageGroup box={[10, 258, 676, 58]} label={t('display.features')}>
        <At box={[129, 278, 182, 23]}>
          <Button onClick={onVoice}>{t('network.voice')}</Button>
        </At>
        <At box={[405, 278, 182, 23]}>
          <Button onClick={onTest}>{t('network.test')}</Button>
        </At>
      </PageGroup>
      <Notes text={note} />
    </DialogPage>
  );
};

/** « Aide supplémentaire ». Le bouton des écrans inactifs reste caché, comme quand il n'y en a pas. */
export const MorePage: React.FC<{ onRefresh: () => void }> = ({ onRefresh }) => {
  const { t } = useTranslation('DxDiag');
  const rows: [text: string, button: string, y: number, onClick: () => void][] = [
    [t('more.directx'), t('more.troubleshoot'), 49, () => openHelp('hardware')],
    [t('more.sound'), t('more.soundButton'), 83, () => openHelp('sound')],
    [t('more.info'), t('more.infoButton'), 117, () => void useAppsStore.getState().launchApp('msinfo32.exe')],
    [t('more.refresh'), t('more.refreshButton'), 151, onRefresh],
  ];
  return (
    <DialogPage size={PAGE}>
      <At box={[10, 11, 675, 26]}>{t('more.intro')}</At>
      {rows.map(([text, button, y, onClick]) => (
        <React.Fragment key={y}>
          <At box={[10, y + 5, 396, 26]}>{text}</At>
          <At box={[417, y, 112, 23]}>
            <Button onClick={onClick}>{button}</Button>
          </At>
        </React.Fragment>
      ))}
    </DialogPage>
  );
};
