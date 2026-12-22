import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import MixerIcon from '@/assets/icons/mixer.svg';
import { SoundChannel, useSoundStore } from '@/common/sound/soundStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { MixerMode, RECORDING_LINES, useMixerStore } from '../mixer';

export const CHANNELS: SoundChannel[] = ['wave', 'synth', 'line', 'cd'];

/** « Propriétés » : lecture ou enregistrement, et les contrôles à montrer. */
export const MixerPropertiesDialog: React.FC<{ windowId: string; onClose: () => void }> = (dialog) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'mixer' });
  const { settings, change } = useMixerStore();
  const [mode, setMode] = useState<MixerMode>(settings.mode);
  const [hidden, setHidden] = useState(settings.hidden);
  const lines: string[] = mode === 'playback' ? ['master', ...CHANNELS] : [...RECORDING_LINES];
  return (
    <PageDialog
      {...dialog}
      title={t('properties')}
      size={[336, 412]}
      ok={[171, 379]}
      cancel={[252, 379]}
      isValid={lines.some((line) => !hidden.includes(line))}
      onSubmit={() => change({ mode, hidden })}
    >
      <At box={[10, 13, 72, 28]}>{t('device')}</At>
      <At box={[82, 13, 243, 21]}><Select value="card" aria-label={t('device')} onChange={() => undefined}><option value="card">Realtek AC&apos;97 Audio</option></Select></At>
      <PageGroup box={[10, 57, 316, 125]} label={t('adjust')}>
        <At box={[20, 86, 130, 16]}><Radio name="mode" label={t('playback')} checked={mode === 'playback'} onChange={() => setMode('playback')} /></At>
        <At box={[20, 115, 130, 16]}><Radio name="mode" label={t('recording')} checked={mode === 'recording'} onChange={() => setMode('recording')} /></At>
        <At box={[20, 146, 60, 16]}><Radio name="mode" label={t('other')} checked={false} disabled onChange={() => undefined} /></At>
        <At box={[82, 144, 232, 21]}><Select value="" aria-label={t('other')} disabled onChange={() => undefined}><option value="" /></Select></At>
      </PageGroup>
      <At box={[10, 190, 316]}>{t('shown')}</At>
      <At box={[10, 210, 316, 156]}>
        <div className={styles.lineList}>
          {lines.map((line) => (
            <Checkbox
              key={line}
              label={t(line)}
              checked={!hidden.includes(line)}
              onChange={({ target }) => setHidden(target.checked ? hidden.filter((name) => name !== line) : [...hidden, line])}
            />
          ))}
        </div>
      </At>
    </PageDialog>
  );
};

/** « Contrôles avancés » : graves et aigus, appliqués aux sons de Windows. */
export const ToneDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'mixer' });
  const { settings, change } = useSoundStore();
  return (
    <Dialog hasHelp windowId={windowId} title={t('advancedFor', { name: t('master') })} onClose={onClose} onEnter={onClose}>
      <DialogPage size={[382, 236]}>
        <At box={[10, 11, 48, 48]}><img src={MixerIcon} width={48} height={48} alt="" /></At>
        <At box={[66, 11, 300]}>{t('advancedNote')}</At>
        <PageGroup box={[10, 64, 360, 130]} label={t('tone')}>
          <At box={[26, 88, 300]}>{t('toneNote')}</At>
          {(['bass', 'treble'] as const).map((band, index) => (
            <React.Fragment key={band}>
              <At box={[26, 113 + index * 40, 80]}>{t(band)}</At>
              <At box={[116, 113 + index * 40, 30]}>{t('low')}</At>
              <At box={[146, 110 + index * 40, 120, 22]}>
                <input type="range" min={-1} max={1} step={0.1} aria-label={t(band)} value={settings.tone[band]} onChange={({ target }) => change({ tone: { ...settings.tone, [band]: Number(target.value) } })} />
              </At>
              <At box={[273, 113 + index * 40, 30]}>{t('high')}</At>
            </React.Fragment>
          ))}
        </PageGroup>
        <At box={[296, 204, 75, 23]}><Button onClick={onClose}>{t('close')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};
