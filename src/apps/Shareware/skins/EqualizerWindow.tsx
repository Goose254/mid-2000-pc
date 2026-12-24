import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zicamp.module.scss';

import { tried } from '@/common/tips/triedStore';
import { useFrame } from './frame';
import { changeZicamp, choosePreset, say, useZicampSetting, zicampSetting } from './player';
import { BANDS, MAX_GAIN, PRESET_IDS } from './rooms';
import { levels } from './spectrum';
import { themeOf } from './themes';

const [WIDTH, HEIGHT] = [259, 28];

const short = (frequency: number): string => (frequency < 1000 ? String(frequency) : `${frequency / 1000}K`);

/** Dix curseurs, un préampli, et d'où l'on écoute. */
export const EqualizerWindow: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { look, bands, preamp, preset } = useZicampSetting((setting) => setting);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // La courbe, et le son qui passe derrière.
  useFrame(() => {
    const canvas = canvasRef.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen) return;
    const colors = getComputedStyle(canvas);
    const lit = colors.getPropertyValue('--lit');
    pen.clearRect(0, 0, WIDTH, HEIGHT);
    pen.fillStyle = lit;
    pen.globalAlpha = 0.28;
    const count = 64;
    levels(count).forEach((level, index) => pen.fillRect((index * WIDTH) / count, HEIGHT - level * HEIGHT, WIDTH / count - 1, level * HEIGHT));
    pen.fillRect(0, HEIGHT / 2, WIDTH, 1);
    pen.globalAlpha = 1;
    const { bands: gains } = zicampSetting();
    const place = (index: number): [number, number] => [((index + 0.5) * WIDTH) / gains.length, HEIGHT / 2 - (gains[index] / MAX_GAIN) * (HEIGHT / 2 - 2)];
    pen.strokeStyle = colors.getPropertyValue('--now');
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.moveTo(0, place(0)[1]);
    gains.forEach((_, index) => {
      const [x, y] = place(index);
      const [before, level] = index === 0 ? [0, y] : place(index - 1);
      pen.bezierCurveTo((before + x) / 2, level, (before + x) / 2, y, x, y);
    });
    pen.lineTo(WIDTH, place(gains.length - 1)[1]);
    pen.stroke();
  });

  const slide = (index: number, value: number) => {
    say(`${index < 0 ? t('preampName') : t('band', { frequency: BANDS[index] })} : ${value > 0 ? '+' : ''}${value} dB`);
    changeZicamp(index < 0 ? { preamp: value, preset } : { bands: bands.map((old, other) => (other === index ? value : old)), preset });
  };

  return (
    <div className={styles.side} style={{ ...themeOf(look), pointerEvents: 'auto' }}>
      <header data-drag-window="">
        {t('equalizer')}
        <button type="button" aria-label={t('close')} onClick={onClose}>×</button>
      </header>
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className={styles.curve} aria-hidden="true" />
      <div className={styles.bands}>
        {[preamp, ...bands].map((value, place) => (
          <label key={place}>
            <input
              type="range"
              min={-MAX_GAIN}
              max={MAX_GAIN}
              value={value}
              aria-label={place === 0 ? t('preampName') : t('band', { frequency: BANDS[place - 1] })}
              aria-valuetext={`${value} dB`}
              onChange={({ target }) => slide(place - 1, Number(target.value))}
              onDoubleClick={() => slide(place - 1, 0)}
            />
            {place === 0 ? t('preamp') : short(BANDS[place - 1])}
          </label>
        ))}
      </div>
      <div className={styles.presets}>
        {PRESET_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === preset}
            title={t(`presets.${id}`)}
            onClick={() => {
              choosePreset(id);
              if (id === 'wall') tried('skins-voisin');
            }}
          >
            {t(`presets.${id}`)}
          </button>
        ))}
      </div>
    </div>
  );
};
