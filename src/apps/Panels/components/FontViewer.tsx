import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';

export interface FontViewerLaunchArgs {
  family: string;
}

const SIZES = [12, 18, 24, 36, 48, 60, 72];

/** Aperçu d'une police (`fontview.exe`) : l'alphabet, puis une phrase dans toutes les tailles. */
export const FontViewerMainWindow: React.FC<SingleWindowProps<FontViewerLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'font' });
  const family = args?.family ?? 'Wine Tahoma';
  const { updateWindow, closeWindow } = useWindowsStore.getState();
  useEffect(() => updateWindow(windowId, { title: `${family} (TrueType)` }), [family, updateWindow, windowId]);

  return (
    <div className={styles.viewer}>
      <div className={styles.viewerBar}>
        <Button onClick={() => closeWindow(windowId)}>{t('done')}</Button>
      </div>
      <div className={styles.sample}>
        <div style={{ font: `24px "${family}"` }}>{family} (TrueType)</div>
        <hr />
        <div>{t('typeface', { family })}</div>
        <hr />
        <div style={{ font: `20px/1.3 "${family}"` }}>
          abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ
          <br />
          1234567890.:,;(&quot;*!?&apos;)
        </div>
        <hr />
        {SIZES.map((size) => (
          <p key={size}>
            <small>{size}</small>
            <span style={{ font: `${size}px "${family}"` }}>{t('pangram')}</span>
          </p>
        ))}
      </div>
    </div>
  );
};
