import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

import { FONT_FAMILIES, FONT_SIZES } from '@/apps/Notepad/font';
import { ToolIcon } from '@/apps/WordPad/components/ToolIcon';
import { Select } from '@/components/atoms/Select/Select';
import type { Bitmap } from '../bitmap';
import { toCanvas } from '../imageFile';
import type { TextFont } from '../textTool';

interface PaletteProps {
  title: string;
  className?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Petite fenêtre d'outils, que l'on déplace par sa barre. */
const Palette: React.FC<PaletteProps> = ({ title, className, onClose, children }) => {
  const { t } = useTranslation('common', { keyPrefix: 'printing' });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = (event: React.PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const bar = event.currentTarget;
    bar.setPointerCapture(event.pointerId);
    const from = { x: event.clientX - offset.x, y: event.clientY - offset.y };
    const move = (moved: PointerEvent) => setOffset({ x: moved.clientX - from.x, y: moved.clientY - from.y });
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', move), { once: true });
  };
  return (
    <div className={`${styles.floating} ${className ?? ''}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }} role="group" aria-label={title}>
      <div className={styles.floatingTitle} onPointerDown={drag}>
        <span>{title}</span>
        <button type="button" aria-label={t('close')} onClick={onClose} />
      </div>
      {children}
    </div>
  );
};

const STYLES = ['bold', 'italic', 'underline'] as const;

/** « Polices » : barre d'outils de l'outil Texte. */
export const TextToolbar: React.FC<{ font: TextFont; onChange: (font: TextFont) => void; onClose: () => void }> = ({ font, onChange, onClose }) => {
  const { t } = useTranslation('Paint', { keyPrefix: 'fonts' });
  return (
    <Palette title={t('title')} className={styles.fonts} onClose={onClose}>
      <div className={styles.fontsBar}>
        <Select aria-label={t('font')} style={{ width: 150 }} value={font.family} onChange={(event) => onChange({ ...font, family: event.target.value })}>
          {FONT_FAMILIES.map((family) => <option key={family}>{family}</option>)}
        </Select>
        <Select aria-label={t('size')} style={{ width: 48 }} value={font.size} onChange={(event) => onChange({ ...font, size: Number(event.target.value) })}>
          {FONT_SIZES.map((size) => <option key={size}>{size}</option>)}
        </Select>
        <Select aria-label={t('script')} style={{ width: 90 }} value="western" onChange={() => undefined}><option value="western">{t('western')}</option></Select>
        {STYLES.map((style) => (
          // La zone de texte garde la main.
          <button key={style} type="button" title={t(style)} aria-label={t(style)} aria-pressed={font[style]} onMouseDown={(event) => event.preventDefault()} onClick={() => onChange({ ...font, [style]: !font[style] })}>
            <ToolIcon name={style} />
          </button>
        ))}
      </div>
    </Palette>
  );
};

const Picture: React.FC<{ bitmap: Bitmap }> = ({ bitmap }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')!.drawImage(toCanvas(bitmap), 0, 0);
  }, [bitmap]);
  return <canvas ref={ref} />;
};

/** « Miniature » : l'image en taille réelle pendant qu'on la travaille agrandie. */
export const Thumbnail: React.FC<{ bitmap: Bitmap; onClose: () => void }> = ({ bitmap, onClose }) => {
  const { t } = useTranslation('Paint');
  return (
    <Palette title={t('thumbnail')} className={styles.thumbnail} onClose={onClose}>
      <div className={styles.thumbnailView}><Picture bitmap={bitmap} /></div>
    </Palette>
  );
};

/** « Afficher l'image » : seule à l'écran, jusqu'au prochain clic ou à la prochaine touche. */
export const FullImage: React.FC<{ bitmap: Bitmap; onClose: () => void }> = ({ bitmap, onClose }) => {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const leave = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      close.current();
    };
    window.addEventListener('keydown', leave, true);
    window.addEventListener('mousedown', leave, true);
    return () => {
      window.removeEventListener('keydown', leave, true);
      window.removeEventListener('mousedown', leave, true);
    };
  }, []);
  return createPortal(<div className={styles.fullImage} data-full-image=""><Picture bitmap={bitmap} /></div>, document.body);
};
