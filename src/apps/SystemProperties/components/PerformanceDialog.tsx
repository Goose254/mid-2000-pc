import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './system.module.scss';

import { VIRTUAL_DRIVES } from '@/apps/Explorer/model';
import { useEffectsStore, VISUAL_EFFECTS, VisualEffect } from '@/common/stores/effectsStore';
import { PageFileMode, SystemSettings, useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';

type PageFile = Pick<SystemSettings, 'pageFile' | 'pageMin' | 'pageMax'>;
type EffectsMode = 'auto' | 'best' | 'fastest' | 'custom';

/** Mémoire de l'ordinateur, et ce que Windows conseille pour elle : une fois et demie. */
const MEMORY = 2048;
const SMALLEST_FILE = 2;
const ADVISED_FILE = MEMORY * 1.5;

const fileSize = ({ pageFile, pageMin }: PageFile): number => ({ custom: pageMin, managed: MEMORY, none: 0 })[pageFile];

/** « Options de performances » : effets visuels, processeur et mémoire. */
export const PerformanceDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'speed' });
  const effects = useEffectsStore();
  const system = useSystemSettingsStore();
  const [off, setOff] = useState<VisualEffect[]>(effects.settings.off);
  const [mode, setMode] = useState<EffectsMode>(off.length === 0 ? 'auto' : off.length === VISUAL_EFFECTS.length ? 'fastest' : 'custom');
  const { processorFor, memoryFor, pageFile, pageMin, pageMax } = system.settings;
  const [draft, setDraft] = useState({ processorFor, memoryFor, pageFile, pageMin, pageMax });
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);

  const choose = (next: EffectsMode) => {
    setMode(next);
    if (next !== 'custom') setOff(next === 'fastest' ? [...VISUAL_EFFECTS] : []);
  };
  const modes: [EffectsMode, number][] = [['auto', 52], ['best', 72], ['fastest', 91], ['custom', 110]];
  const hasNewEffects = off.length !== effects.settings.off.length || off.some((effect) => !effects.settings.off.includes(effect));
  const hasNewSettings = (Object.keys(draft) as (keyof typeof draft)[]).some((key) => draft[key] !== system.settings[key]);

  return (
    <>
      <SheetDialog
        windowId={windowId}
        title={t('title')}
        width={369}
        panelHeight={365}
        hasChanges={hasNewEffects || hasNewSettings}
        onApply={() => {
          effects.change({ off });
          if (off.length === VISUAL_EFFECTS.length) tried('meilleures-performances');
          system.change(draft);
        }}
        onClose={onClose}
        tabs={[
          {
            label: t('effects'),
            content: (
              <DialogPage size={[366, 309]}>
                <At box={[9, 10, 345, 29]}>{t('effectsNote')}</At>
                {modes.map(([value, top]) => (
                  <At key={value} box={[9, top, 352, 13]} className={styles.oneLine}><Radio name="effects" label={t(value)} checked={mode === value} onChange={() => choose(value)} /></At>
                ))}
                <At box={[9, 130, 348, 177]} className={styles.effects}>
                  {VISUAL_EFFECTS.map((effect) => (
                    <Checkbox
                      key={effect}
                      label={t(`effect.${effect}`)}
                      checked={!off.includes(effect)}
                      onChange={({ target }) => {
                        setMode('custom');
                        setOff(target.checked ? off.filter((other) => other !== effect) : [...off, effect]);
                      }}
                    />
                  ))}
                </At>
              </DialogPage>
            ),
          },
          {
            label: t('advanced'),
            content: (
              <DialogPage size={[340, 362]}>
                <PageGroup box={[10, 13, 320, 107]} label={t('processor')}>
                  <At box={[21, 31, 302, 39]}>{t('processorNote')}</At>
                  <At box={[21, 75, 298]}>{t('adjust')}</At>
                  <At box={[21, 96, 112, 18]}><Radio name="processor" label={t('programs')} checked={draft.processorFor === 'programs'} onChange={() => setDraft({ ...draft, processorFor: 'programs' })} /></At>
                  <At box={[144, 96, 165, 18]}><Radio name="processor" label={t('services')} checked={draft.processorFor === 'services'} onChange={() => setDraft({ ...draft, processorFor: 'services' })} /></At>
                </PageGroup>
                <PageGroup box={[10, 128, 320, 104]} label={t('memory')}>
                  <At box={[21, 148, 298, 26]}>{t('memoryNote')}</At>
                  <At box={[21, 180, 298]}>{t('adjust')}</At>
                  <At box={[21, 200, 112, 20]}><Radio name="memory" label={t('programs')} checked={draft.memoryFor === 'programs'} onChange={() => setDraft({ ...draft, memoryFor: 'programs' })} /></At>
                  <At box={[144, 200, 128, 20]}><Radio name="memory" label={t('cache')} checked={draft.memoryFor === 'cache'} onChange={() => setDraft({ ...draft, memoryFor: 'cache' })} /></At>
                </PageGroup>
                <PageGroup box={[10, 244, 320, 107]} label={t('virtual')}>
                  <At box={[21, 263, 298, 26]}>{t('virtualNote')}</At>
                  <At box={[21, 294, 188, 26]}>{t('total')}</At>
                  <At box={[220, 299, 75]}>{t('megabytes', { size: fileSize(draft) })}</At>
                  <At box={[244, 320, 75, 23]}><Button onClick={() => setIsMemoryOpen(true)}>{t('change')}</Button></At>
                </PageGroup>
              </DialogPage>
            ),
          },
        ]}
      />
      {isMemoryOpen && <VirtualMemoryDialog windowId={windowId} settings={draft} onSubmit={(changes) => setDraft({ ...draft, ...changes })} onClose={() => setIsMemoryOpen(false)} />}
    </>
  );
};

/** « Mémoire virtuelle » : le fichier d'échange du seul disque. */
const VirtualMemoryDialog: React.FC<{ windowId: string; settings: PageFile; onSubmit: (settings: PageFile) => void; onClose: () => void }> = ({ windowId, settings, onSubmit, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'speed' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  /** Ce qui est défini, et ce qui est seulement tapé : « Définir » passe de l'un à l'autre. */
  const [chosen, setChosen] = useState<PageFile>({ pageFile: settings.pageFile, pageMin: settings.pageMin, pageMax: settings.pageMax });
  const [mode, setMode] = useState<PageFileMode>(settings.pageFile);
  const [min, setMin] = useState(String(settings.pageMin));
  const [max, setMax] = useState(String(settings.pageMax));
  const [error, setError] = useState<string | null>(null);
  const free = Math.floor((VIRTUAL_DRIVES.find(({ totalBytes }) => totalBytes)?.freeBytes ?? 0) / 2 ** 20);
  const limit = Math.min(4096, free);
  const set = () => {
    const [pageMin, pageMax] = [Number(min), Number(max)];
    if (mode === 'custom' && !(pageMin >= SMALLEST_FILE && pageMin <= limit)) setError(t('badMin', { limit }));
    else if (mode === 'custom' && !(pageMax >= pageMin && pageMax <= limit)) setError(t('badMax', { limit }));
    else setChosen({ pageFile: mode, pageMin: mode === 'custom' ? pageMin : chosen.pageMin, pageMax: mode === 'custom' ? pageMax : chosen.pageMax });
  };
  const inUse = { custom: `${chosen.pageMin} - ${chosen.pageMax}`, managed: t('managedShort'), none: t('noneShort') }[chosen.pageFile];
  const option = (value: PageFileMode) => <Radio name="page-file" label={t(value === 'custom' ? 'customSize' : value)} checked={mode === value} onChange={() => setMode(value)} />;

  return (
    <PageDialog windowId={windowId} title={t('virtual')} size={[338, 406]} ok={[174, 374]} cancel={[255, 374]} onSubmit={() => onSubmit(chosen)} onClose={onClose}>
      <At box={[12, 13, 140]}>{t('drive')}</At>
      <At box={[166, 13, 165]}>{t('driveFile')}</At>
      <At box={[10, 29, 316, 76]}>
        <DetailsList label={t('drive')} columns={[{ width: 154 }, {}]} rows={[{ id: 'c', cells: ['C:', inUse] }]} selected="c" onSelect={() => undefined} />
      </At>
      <PageGroup box={[10, 110, 316, 167]} label={t('driveSize')}>
        <At box={[21, 130, 108]}>{t('driveName')}</At>
        <At box={[148, 130, 135]}>C:</At>
        <At box={[21, 145, 120]}>{t('free')}</At>
        <At box={[148, 145, 100]}>{t('megabytes', { size: free })}</At>
        <At box={[21, 164, 180, 16]}>{option('custom')}</At>
        <At box={[24, 184, 120]}>{t('min')}</At>
        <At box={[148, 179, 60, 23]}><Input aria-label={t('min')} disabled={mode !== 'custom'} value={min} maxLength={4} onChange={({ target }) => setMin(target.value.replace(/\D/g, ''))} /></At>
        <At box={[24, 210, 120]}>{t('max')}</At>
        <At box={[148, 205, 60, 23]}><Input aria-label={t('max')} disabled={mode !== 'custom'} value={max} maxLength={4} onChange={({ target }) => setMax(target.value.replace(/\D/g, ''))} /></At>
        <At box={[21, 232, 207, 16]}>{option('managed')}</At>
        <At box={[21, 252, 204, 16]}>{option('none')}</At>
        <At box={[244, 249, 75, 23]}><Button onClick={set}>{t('set')}</Button></At>
      </PageGroup>
      <PageGroup box={[10, 283, 316, 81]} label={t('allDrives')}>
        <At box={[22, 302, 118]}>{t('smallest')}</At>
        <At box={[141, 302, 78]}>{t('megabytes', { size: SMALLEST_FILE })}</At>
        <At box={[22, 320, 118]}>{t('advised')}</At>
        <At box={[141, 320, 78]}>{t('megabytes', { size: ADVISED_FILE })}</At>
        <At box={[22, 338, 118]}>{t('allocated')}</At>
        <At box={[141, 338, 123]}>{t('megabytes', { size: fileSize(settings) })}</At>
      </PageGroup>
      {error && <MessageBox windowId={windowId} title={t('virtual')} icon="error" message={error} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </PageDialog>
  );
};
