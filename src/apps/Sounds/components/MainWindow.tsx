import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './sounds.module.scss';

import { HardwareTab } from '@/apps/Panels/components/HardwareTab';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { MachineNoiseSettings, useMachineNoiseStore } from '@/common/machine';
import { EVENT_SOUNDS, playSound, SOUND_EVENTS, SoundEvent } from '@/common/sound/playSound';
import { SoundSettings, useSoundStore } from '@/common/sound/soundStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import SoundIcon from '@/assets/icons/sound.svg';
import DeviceIcon from '@/assets/program-icons/WMM2RES.dll_14_411.png';
import MicrophoneIcon from '@/assets/icons/recorder.svg';
import MidiIcon from '@/assets/icons/keyboard.svg';
import MutedIcon from '@/assets/icons/sound-muted.svg';

/** « Propriétés de Sons et périphériques audio ». */
export const SoundsMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Sounds');
  const { settings, change } = useSoundStore();
  const [draft, setDraft] = useState<SoundSettings>(settings);
  const noise = useMachineNoiseStore();
  const [noiseDraft, setNoiseDraft] = useState<MachineNoiseSettings>(noise.settings);
  const editNoise = (changes: Partial<MachineNoiseSettings>) => setNoiseDraft((current) => ({ ...current, ...changes }));
  const hasNoiseChanges = noiseDraft.isOn !== noise.settings.isOn || noiseDraft.level !== noise.settings.level;
  const [event, setEvent] = useState<SoundEvent>('startup');
  const edit = (changes: Partial<SoundSettings>) => setDraft((current) => ({ ...current, ...changes }));
  const hasChanges = (Object.keys(draft) as (keyof SoundSettings)[]).some((key) => draft[key] !== settings[key]);

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges || hasNoiseChanges}
      onApply={() => {
        change(draft);
        if (!hasNoiseChanges) return;
        noise.change(noiseDraft);
        tried('bruits-de-l-ordinateur');
      }}
      tabs={[
        {
          label: t('volume'),
          content: (
            <div className={styles.panel}>
              <div className={styles.device}>
                <img src={draft.isMuted ? MutedIcon : DeviceIcon} alt="" />
                <strong>Realtek AC'97 Audio</strong>
              </div>
              <fieldset>
                <legend>{t('deviceVolume')}</legend>
                <div className={styles.slider}>
                  <span>{t('low')}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    aria-label={t('deviceVolume')}
                    value={Math.round(draft.volume * 100)}
                    onChange={({ target }) => edit({ volume: Number(target.value) / 100 })}
                  />
                  <span>{t('high')}</span>
                </div>
                <Checkbox label={t('mute')} checked={draft.isMuted} onChange={({ target }) => edit({ isMuted: target.checked })} />
                <Checkbox label={t('trayIcon')} checked={draft.showTrayIcon} onChange={({ target }) => edit({ showTrayIcon: target.checked })} />
              </fieldset>
              <fieldset>
                <legend>{t('machineNoise')}</legend>
                <Checkbox label={t('machineNoiseOn')} checked={noiseDraft.isOn} onChange={({ target }) => editNoise({ isOn: target.checked })} />
                <div className={styles.slider}>
                  <span>{t('low')}</span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    disabled={!noiseDraft.isOn}
                    aria-label={t('machineNoiseLevel')}
                    value={Math.round(noiseDraft.level * 100)}
                    onChange={({ target }) => editNoise({ level: Number(target.value) / 100 })}
                  />
                  <span>{t('high')}</span>
                </div>
              </fieldset>
            </div>
          ),
        },
        {
          label: t('sounds'),
          content: (
            <div className={styles.panel}>
              <p>{t('schemeDescription')}</p>
              <label className={styles.field}>
                {t('scheme')}
                <Select value={draft.scheme} onChange={({ target }) => edit({ scheme: target.value as SoundSettings['scheme'] })}>
                  <option value="windows">{t('windowsScheme')}</option>
                  <option value="none">{t('noSounds')}</option>
                </Select>
              </label>
              <div>{t('events')}</div>
              <div className={styles.events} role="listbox" aria-label={t('events')}>
                {SOUND_EVENTS.map((name) => (
                  <button key={name} type="button" role="option" aria-selected={name === event} onClick={() => setEvent(name)}>
                    {draft.scheme === 'windows' && EVENT_SOUNDS[name] && <img src={SoundIcon} alt="" />}
                    {t(`event.${name}`)}
                  </button>
                ))}
              </div>
              <Button
                disabled={draft.scheme === 'none' || !EVENT_SOUNDS[event]}
                onClick={() => {
                  playSound(event);
                  tried('ecouter-les-sons');
                }}
              >
                {t('play')}
              </Button>
            </div>
          ),
        },
        {
          label: t('audio'),
          content: (
            <div className={styles.panel}>
              {[
                { kind: 'playback', icon: DeviceIcon, device: "Realtek AC'97 Audio", app: 'sndvol32.exe' },
                { kind: 'recording', icon: MicrophoneIcon, device: "Realtek AC'97 Audio", app: 'sndrec32.exe' },
                { kind: 'midi', icon: MidiIcon, device: 'Microsoft GS Wavetable SW Synth', app: 'sndvol32.exe' },
              ].map(({ kind, icon, device, app }) => (
                <fieldset key={kind}>
                  <legend>{t(kind)}</legend>
                  <div className={styles.device}>
                    <img src={icon} alt="" />
                    <span>
                      {t('defaultDevice')}
                      <br />
                      <strong>{device}</strong>
                    </span>
                    <Button onClick={() => void useAppsStore.getState().launchApp(app)}>{t('volumeButton')}</Button>
                  </div>
                </fieldset>
              ))}
            </div>
          ),
        },
        {
          label: t('hardware'),
          content: <HardwareTab icon={DeviceIcon} device="Realtek AC'97 Audio" kind={t('deviceKind')} />,
        },
      ]}
    />
  );
};
