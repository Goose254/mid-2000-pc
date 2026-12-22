import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './remoteDesktop.module.scss';

import ComputerIcon from '@/assets/remote-desktop/computer.png';
import Colors15 from '@/assets/remote-desktop/colors-15.png';
import Colors16 from '@/assets/remote-desktop/colors-16.png';
import Colors24 from '@/assets/remote-desktop/colors-24.png';
import Colors8 from '@/assets/remote-desktop/colors-8.png';
import DevicesIcon from '@/assets/remote-desktop/devices.png';
import DisplayIcon from '@/assets/remote-desktop/display.png';
import FolderIcon from '@/assets/remote-desktop/folder.png';
import KeyboardIcon from '@/assets/remote-desktop/keyboard.png';
import SoundIcon from '@/assets/remote-desktop/sound.png';
import SpeedIcon from '@/assets/remote-desktop/speed.png';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { At, Box, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { desktopSizes, EFFECTS, effectsOf, RdpSettings, Speed, SPEEDS, speedOf } from '../rdp';

const COLOR_BARS = { 8: Colors8, 15: Colors15, 16: Colors16, 24: Colors24 };
const PAGE: [number, number] = [384, 297];

interface AddressFieldProps {
  value: string;
  recents: string[];
  onChange: (address: string) => void;
  onBrowse: () => void;
}

/** Nom de l'ordinateur, avec les précédents et « <Parcourir...> ». */
export const AddressField: React.FC<AddressFieldProps> = ({ value, recents, onChange, onBrowse }) => {
  const { t } = useTranslation('RemoteDesktop');
  const browse = t('browse.entry');
  return (
    <Input
      aria-label={t('computer')}
      spellCheck={false}
      // Donnée en tableau, la valeur ne filtre pas la liste : tous les ordinateurs restent proposés.
      value={[value]}
      dropdownOptions={[...recents, browse]}
      onChange={({ target }) => onChange(target.value)}
      onDropdownValueSelect={(chosen) => (chosen === browse ? onBrowse() : onChange(chosen))}
    />
  );
};

interface OptionsProps {
  settings: RdpSettings;
  password: string;
  addressField: React.ReactNode;
  onChange: (changes: Partial<RdpSettings>) => void;
  onPassword: (password: string) => void;
  onSave: () => void;
  onOpen: () => void;
}

/** Les cinq onglets d'« Options >> ». */
export const Options: React.FC<OptionsProps> = ({ settings, password, addressField, onChange, onPassword, onSave, onOpen }) => {
  const { t } = useTranslation('RemoteDesktop');
  /** « Personnalisé » reste choisi même si les cases reviennent à une vitesse connue. */
  const [isCustom, setIsCustom] = useState(false);
  const speed: Speed = isCustom ? 'custom' : speedOf(settings.effects);
  const sizes = desktopSizes({ width: window.innerWidth, height: window.innerHeight });
  const sizeIndex = settings.size ? Math.max(0, sizes.findIndex((size) => size?.width === settings.size?.width)) : sizes.length - 1;

  const text = (name: 'username' | 'domain' | 'program' | 'programFolder', box: Box, disabled = false) => (
    <At box={box}>
      <Input aria-label={t(name)} disabled={disabled} value={settings[name]} onChange={({ target }) => onChange({ [name]: target.value })} />
    </At>
  );
  const checkbox = (name: 'savesPassword' | 'hasBar' | 'drives' | 'printers' | 'ports' | 'smartCards' | 'startsProgram', x: number, y: number) => (
    <At box={[x, y, 320, 16]}>
      <Checkbox label={t(name)} checked={settings[name]} onChange={({ target }) => onChange({ [name]: target.checked })} />
    </At>
  );
  const icon = (source: string, x: number, y: number) => (
    <At box={[x, y, 32, 32]}>
      <img src={source} alt="" />
    </At>
  );

  const pages: Record<string, React.ReactNode> = {
    general: (
      <>
        <PageGroup box={[4, 6, 375, 205]} label={t('logonSettings')}>
          {icon(ComputerIcon, 20, 24)}
          <At box={[64, 24, 285]}>{t('logonHint')}</At>
          <At box={[68, 62, 88]}>{t('computer')}</At>
          <At box={[158, 60, 198, 22]}>{addressField}</At>
          <At box={[68, 98, 88]}>{t('username')}</At>
          {text('username', [158, 96, 198, 23])}
          <At box={[68, 128, 88]}>{t('password')}</At>
          <At box={[158, 127, 198, 23]}>
            <Input type="password" autoComplete="off" aria-label={t('password')} value={password} onChange={({ target }) => onPassword(target.value)} />
          </At>
          <At box={[68, 159, 88]}>{t('domain')}</At>
          {text('domain', [158, 158, 198, 23])}
          {checkbox('savesPassword', 68, 187)}
        </PageGroup>
        <PageGroup box={[4, 213, 375, 80]} label={t('connectionSettings')}>
          {icon(FolderIcon, 20, 228)}
          <At box={[64, 231, 305]}>{t('connectionHint')}</At>
          <At box={[132, 264, 98, 23]}>
            <Button onClick={onSave}>{t('saveAs')}</Button>
          </At>
          <At box={[236, 264, 98, 23]}>
            <Button onClick={onOpen}>{t('openFile')}</Button>
          </At>
        </PageGroup>
      </>
    ),
    display: (
      <>
        <PageGroup box={[4, 6, 375, 115]} label={t('size')}>
          {icon(DisplayIcon, 18, 28)}
          <At box={[58, 29, 310]}>{t('sizeHint')}</At>
          <At box={[86, 67, 36]}>{t('less')}</At>
          <At box={[124, 63, 126, 24]}>
            <input
              type="range"
              aria-label={t('size')}
              min={0}
              max={sizes.length - 1}
              value={sizeIndex}
              onChange={({ target }) => onChange({ size: sizes[Number(target.value)] })}
            />
          </At>
          <At box={[256, 67, 27]}>{t('more')}</At>
          <At box={[58, 98, 258]} className={styles.centered}>
            <span className="pixel-center">{settings.size ? t('pixels', settings.size) : t('fullScreen')}</span>
          </At>
        </PageGroup>
        <PageGroup box={[4, 122, 375, 115]} label={t('colors')}>
          <At box={[32, 145, 170, 21]}>
            <Select
              aria-label={t('colors')}
              value={settings.colors}
              onChange={({ target }) => onChange({ colors: Number(target.value) as RdpSettings['colors'] })}
            >
              {([8, 15, 16, 24] as const).map((depth) => (
                <option key={depth} value={depth}>
                  {t(`depth.${depth}`)}
                </option>
              ))}
            </Select>
          </At>
          <At box={[33, 172, 166, 16]} className={styles.colorBar}>
            <img src={COLOR_BARS[settings.colors]} alt="" />
          </At>
          <At box={[33, 195, 332]}>{t('colorsNote')}</At>
        </PageGroup>
        {checkbox('hasBar', 4, 246)}
      </>
    ),
    resources: (
      <>
        <PageGroup box={[8, 6, 372, 58]} label={t('sound')}>
          {icon(SoundIcon, 21, 22)}
          <At box={[70, 27, 246, 21]}>
            <Select aria-label={t('sound')} value={settings.sound} onChange={({ target }) => onChange({ sound: Number(target.value) as RdpSettings['sound'] })}>
              <option value={0}>{t('soundHere')}</option>
              <option value={2}>{t('soundOff')}</option>
              <option value={1}>{t('soundThere')}</option>
            </Select>
          </At>
        </PageGroup>
        <PageGroup box={[8, 66, 372, 78]} label={t('keyboard')}>
          {icon(KeyboardIcon, 21, 81)}
          <At box={[70, 81, 300]} className={styles.wrap}>
            {t('keyboardHint')}
          </At>
          <At box={[70, 114, 246, 21]}>
            <Select
              aria-label={t('keyboard')}
              value={settings.keyboard}
              onChange={({ target }) => onChange({ keyboard: Number(target.value) as RdpSettings['keyboard'] })}
            >
              <option value={0}>{t('keysHere')}</option>
              <option value={1}>{t('keysThere')}</option>
              <option value={2}>{t('keysFull')}</option>
            </Select>
          </At>
        </PageGroup>
        <PageGroup box={[8, 146, 372, 146]} label={t('devices')}>
          {icon(DevicesIcon, 21, 162)}
          <At box={[70, 163, 300]}>{t('devicesHint')}</At>
          {checkbox('drives', 70, 199)}
          {checkbox('printers', 70, 222)}
          {checkbox('ports', 70, 245)}
          {checkbox('smartCards', 70, 268)}
        </PageGroup>
      </>
    ),
    programs: (
      <PageGroup box={[8, 6, 372, 140]} label={t('startProgram')}>
        {checkbox('startsProgram', 20, 25)}
        <At box={[44, 46, 306]} className={settings.startsProgram ? '' : styles.off}>
          {t('program')}
        </At>
        {text('program', [44, 65, 312, 23], !settings.startsProgram)}
        <At box={[44, 93, 306]} className={settings.startsProgram ? '' : styles.off}>
          {t('programFolder')}
        </At>
        {text('programFolder', [44, 112, 312, 23], !settings.startsProgram)}
      </PageGroup>
    ),
    advanced: (
      <PageGroup box={[8, 6, 372, 271]} label={t('performance')}>
        {icon(SpeedIcon, 21, 24)}
        <At box={[64, 31, 302]}>{t('speedHint')}</At>
        <At box={[64, 70, 237, 21]}>
          <Select
            aria-label={t('speedHint')}
            value={speed}
            onChange={({ target }) => {
              const next = target.value as Speed;
              setIsCustom(next === 'custom');
              if (next !== 'custom') onChange({ effects: effectsOf(next) });
            }}
          >
            {SPEEDS.map((name) => (
              <option key={name} value={name}>
                {t(`speed.${name}`)}
              </option>
            ))}
          </Select>
        </At>
        <At box={[64, 99, 302]}>{t('allow')}</At>
        {EFFECTS.map((effect, index) => (
          <At key={effect} box={[64, 129 + 21 * index, 310, 16]}>
            <Checkbox
              label={t(`effect.${effect}`)}
              checked={settings.effects.includes(effect)}
              onChange={({ target }) => {
                setIsCustom(false);
                onChange({ effects: EFFECTS.filter((name) => (name === effect ? target.checked : settings.effects.includes(name))) });
              }}
            />
          </At>
        ))}
      </PageGroup>
    ),
  };

  return (
    <Tabs className={`react-tabs ${styles.tabs}`}>
      <TabList>
        {Object.keys(pages).map((name) => (
          <Tab key={name}>{t(`tab.${name}`)}</Tab>
        ))}
      </TabList>
      {Object.entries(pages).map(([name, page]) => (
        <TabPanel key={name}>
          <div className={styles.panel}>
            <DialogPage size={PAGE}>{page}</DialogPage>
          </div>
        </TabPanel>
      ))}
    </Tabs>
  );
};
