import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './casse.module.scss';

import { drawingOf } from './drawings';
import { FINDS } from './innards';
import { TOOLS, ToolId } from './wreck';

interface ToolboxProps {
  tool: ToolId;
  found: number;
  onPick: (tool: ToolId) => void;
  onClean: () => void;
  onQuit: () => void;
}

/** La caisse de Sandrine : un tiroir rouge, un trou de mousse par outil. */
export const Toolbox: React.FC<ToolboxProps> = ({ tool, found, onPick, onClean, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'cassebureau' });
  return (
    <div className={styles.toolbox} role="toolbar" aria-label={t('toolbox')} onPointerDown={(event) => event.stopPropagation()}>
      <div className={styles.tray}>
        {TOOLS.map((id, index) => (
          <button key={id} type="button" className={styles.slot} aria-pressed={tool === id} aria-label={t(`tools.${id}`)} title={t(`tools.${id}`)} onClick={() => onPick(id)}>
            <span dangerouslySetInnerHTML={drawingOf(id)} />
            <i>{index + 1}</i>
          </button>
        ))}
      </div>
      <div className={styles.side}>
        <button type="button" onClick={onClean}>{t('reset')}</button>
        <button type="button" onClick={onQuit}>{t('quit')}</button>
      </div>
      <p>
        <span>{t('hint')}</span>
        <b>{t('found', { count: found, total: FINDS.length })}</b>
      </p>
    </div>
  );
};
