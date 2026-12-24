import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './demo.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { DemoSetting, useSharewareStore } from '../settings';

const SIZES: DemoSetting['size'][] = ['screen', 'xga', 'vga', 'cga'];
const TILE = 6;
const FONT = "16px 'PerfectDOS'";

/** Le titre en carreaux de cuisine : un carreau par pixel de lettre, comme sur le mur de la Démo. */
const drawTiles = (canvas: HTMLCanvasElement, word: string): void => {
  const context = canvas.getContext('2d');
  if (!context) return;
  const [columns, rows] = [Math.ceil(canvas.width / TILE), Math.ceil(canvas.height / TILE)];
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  pen.font = FONT;
  pen.textBaseline = 'top';
  pen.fillText(word, Math.floor((columns - word.length * 9) / 2), Math.floor((rows - 14) / 2));
  const { data } = pen.getImageData(0, 0, columns, rows);
  context.fillStyle = '#8f8a80';
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let index = 0; index < columns * rows; index += 1) {
    const [x, y] = [index % columns, Math.floor(index / columns)];
    // Deux carreaux voisins n'ont jamais tout à fait la même teinte.
    const shade = ((x * 7 + y * 13 + x * y) % 5) - 2;
    context.fillStyle = data[index * 4 + 3] > 110 ? `hsl(218 72% ${32 + shade * 1.6}%)` : `hsl(48 18% ${89 + shade * 1.4}%)`;
    context.fillRect(x * TILE, y * TILE, TILE - 1, TILE - 1);
    context.fillStyle = 'rgb(255 255 255 / 35%)';
    context.fillRect(x * TILE, y * TILE, TILE - 1, 1);
  }
};

interface ConfigProps {
  windowId: string;
  /** Le dernier essai n'a pas trouvé de carte 3D. */
  hasNoCard: boolean;
  onStart: (setting: DemoSetting) => void;
  onQuit: () => void;
}

/** La boîte que toute démo ouvrait avant de prendre l'écran. */
export const Config: React.FC<ConfigProps> = ({ windowId, hasNoCard, onStart, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'demo' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [setting, setSetting] = useState(() => useSharewareStore.getState().settings.demo);
  const [isWarned, setIsWarned] = useState(hasNoCard);
  const tilesRef = useRef<HTMLCanvasElement>(null);
  const title = t('wall.potato');
  useEffect(() => {
    const draw = () => tilesRef.current && drawTiles(tilesRef.current, title);
    void (document.fonts?.load(FONT) ?? Promise.resolve()).then(draw);
  }, [title]);
  const change = (more: Partial<DemoSetting>) => setSetting((old) => ({ ...old, ...more }));
  const start = () => {
    useSharewareStore.getState().change({ demo: setting });
    onStart(setting);
  };
  return (
    <form
      className={styles.config}
      onSubmit={(event) => {
        event.preventDefault();
        start();
      }}
    >
      <canvas ref={tilesRef} width={366} height={108} role="img" aria-label={title} />
      <p>{t('config.about')}</p>
      <fieldset>
        <legend>{t('config.picture')}</legend>
        <label className={styles.size}>
          {t('config.size')}
          <Select value={setting.size} onChange={({ target }) => change({ size: target.value as DemoSetting['size'] })}>
            {SIZES.map((size) => <option key={size} value={size}>{t(`config.sizes.${size}`)}</option>)}
          </Select>
        </label>
        <Checkbox label={t('config.full')} checked={setting.isFull} onChange={({ target }) => change({ isFull: target.checked })} />
      </fieldset>
      <Checkbox label={t('config.music')} checked={setting.hasMusic} onChange={({ target }) => change({ hasMusic: target.checked })} />
      <Checkbox label={t('config.loops')} checked={setting.loops} onChange={({ target }) => change({ loops: target.checked })} />
      <div className={styles.buttons}>
        <Button type="submit" data-autofocus="">{t('config.start')}</Button>
        <Button type="button" onClick={onQuit}>{t('config.quit')}</Button>
      </div>
      {isWarned && <MessageBox windowId={windowId} title={t('config.title')} icon="error" message={t('noCard')} confirmLabel={tDialog('ok')} onConfirm={() => setIsWarned(false)} onCancel={() => setIsWarned(false)} />}
    </form>
  );
};
