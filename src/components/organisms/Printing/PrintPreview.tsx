import React, { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Printing.module.scss';

import { PageBox, PageSetup } from '@/common/printing/page';
import { Button } from '@/components/atoms/Button/Button';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { PageView, PrintedDocument } from './PageView';

interface PrintPreviewProps {
  document: PrintedDocument;
  setup: PageSetup;
  box: PageBox;
  count: number;
  onPrint: () => void;
  onClose: () => void;
}

/** Page entière, puis deux agrandissements. */
const ZOOMS = [0, 0.75, 1.25];

/** « Aperçu avant impression » : prend la place du document dans sa fenêtre. */
export const PrintPreview: React.FC<PrintPreviewProps> = ({ document, setup, box, count, onPrint, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'printing' });
  const deskRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [isDouble, setIsDouble] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [fit, setFit] = useState(0.4);
  const shown = isDouble ? 2 : 1;

  useLayoutEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const observer = new ResizeObserver(() => setFit(Math.max(0.1, Math.min((desk.clientHeight - 24) / box.height, (desk.clientWidth - 12 - shown * 12) / shown / box.width))));
    observer.observe(desk);
    return () => observer.disconnect();
  }, [box, shown]);

  const move = (step: number) => setPage((current) => Math.max(1, Math.min(count, current + step)));
  const last = Math.min(count, page + shown - 1);
  return (
    <div
      className={styles.preview}
      onKeyDown={(event) => {
        const action = { Escape: onClose, PageDown: () => move(shown), PageUp: () => move(-shown) }[event.key];
        if (!action) return;
        event.preventDefault();
        event.stopPropagation();
        action();
      }}
    >
      <div className={styles.previewBar} role="toolbar" aria-label={t('preview')}>
        <Button autoFocus onClick={onPrint}>{t('print')}</Button>
        <Button disabled={last >= count} onClick={() => move(shown)}>{t('next')}</Button>
        <Button disabled={page <= 1} onClick={() => move(-shown)}>{t('previous')}</Button>
        <Button disabled={count < 2} onClick={() => { setIsDouble(!isDouble); setZoom(0); }}>{t(isDouble ? 'onePage' : 'twoPages')}</Button>
        <Button disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>{t('zoomIn')}</Button>
        <Button disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>{t('zoomOut')}</Button>
        <Button onClick={onClose}>{t('close')}</Button>
      </div>
      <div ref={deskRef} className={styles.desk} onDoubleClick={() => setZoom((zoom + 1) % ZOOMS.length)}>
        {Array.from({ length: last - page + 1 }, (_, index) => (
          <PageView key={page + index} document={document} setup={setup} box={box} page={page + index} scale={ZOOMS[zoom] || fit} />
        ))}
      </div>
      <WindowStatusBar>
        <StatusBarItem role="status">{last > page ? t('pages', { from: page, to: last }) : t('page', { page })}</StatusBarItem>
      </WindowStatusBar>
    </div>
  );
};
