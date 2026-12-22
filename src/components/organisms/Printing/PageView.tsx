import React from 'react';
import styles from './Printing.module.scss';

import { expandHeader, PageBox, PageSetup } from '@/common/printing/page';

/** Le texte coule d'une page à l'autre comme d'une colonne à la suivante : le navigateur fait la coupe. */
const columnStyle = ({ innerWidth, innerHeight }: PageBox): React.CSSProperties => ({ height: innerHeight, columnWidth: innerWidth, columnGap: 0 });

/** Nombre de pages d'un document. */
export const countPages = (html: string, box: PageBox): number => {
  const frame = document.createElement('div');
  frame.className = styles.measure;
  frame.style.width = `${box.innerWidth}px`;
  const flow = document.createElement('div');
  flow.className = styles.flow;
  Object.assign(flow.style, { height: `${box.innerHeight}px`, columnWidth: `${box.innerWidth}px`, columnGap: '0' });
  flow.innerHTML = html;
  frame.append(flow);
  document.body.append(frame);
  const pages = Math.max(1, Math.round(flow.scrollWidth / box.innerWidth));
  frame.remove();
  return pages;
};

export interface PrintedDocument {
  name: string;
  html: string;
  /** Imprime l'en-tête et le pied de page réglés dans « Mise en page » (Bloc-notes). */
  hasHeader?: boolean;
  date: string;
  time: string;
}

interface PageViewProps {
  document: PrintedDocument;
  setup: PageSetup;
  box: PageBox;
  /** Numéro de page, à partir de 1. */
  page: number;
  scale: number;
}

/** Une feuille de papier, à l'échelle voulue. */
export const PageView: React.FC<PageViewProps> = ({ document: { name, html, hasHeader, date, time }, setup, box, page, scale }) => {
  const line = (template: string, isFooter: boolean) => {
    const parts = expandHeader(template, { file: name, page, date, time });
    return (
      <div className={styles.header} style={{ left: box.x, width: box.innerWidth, [isFooter ? 'bottom' : 'top']: Math.max(8, box.y / 2 - 8) }}>
        <span>{parts.left}</span>
        <span>{parts.center}</span>
        <span>{parts.right}</span>
      </div>
    );
  };
  return (
    <div className={styles.paper} data-print-page={page} style={{ width: Math.round(box.width * scale), height: Math.round(box.height * scale) }}>
      <div className={styles.print} style={{ width: box.width, height: box.height, transform: `scale(${scale})` }}>
        {hasHeader && line(setup.header, false)}
        <div className={styles.area} style={{ left: box.x, top: box.y, width: box.innerWidth, height: box.innerHeight }}>
          <div className={styles.flow} style={{ ...columnStyle(box), marginLeft: -(page - 1) * box.innerWidth }} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        {hasHeader && line(setup.footer, true)}
      </div>
    </div>
  );
};
