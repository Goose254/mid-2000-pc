import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { tried } from '@/common/tips/triedStore';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import ControllerIcon from '@/assets/icons/gamepad.svg';

interface PadState {
  id: string;
  /** Numéros des boutons enfoncés. */
  pressed: number[];
  axes: number[];
}

const readPads = (): PadState[] =>
  navigator.getGamepads().flatMap((pad) =>
    pad ? [{ id: pad.id, pressed: pad.buttons.flatMap(({ pressed }, index) => (pressed ? [index + 1] : [])), axes: pad.axes.map((axis) => Math.round(axis * 10) / 10) }] : []
  );

/** « Contrôleurs de jeu » (`joy.cpl`) : les vraies manettes, avec leurs boutons en direct. */
export const GameControllersMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'controllers' });
  const [pads, setPads] = useState<PadState[]>([]);

  useEffect(() => {
    let shown = '';
    const timer = window.setInterval(() => {
      const next = readPads();
      const text = JSON.stringify(next);
      if (text !== shown) setPads(next);
      if (next.length > 0) tried('tester-une-manette');
      shown = text;
    }, 80);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={false}
      onApply={() => {}}
      tabs={[
        {
          label: t('tab'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={ControllerIcon} alt="" />
                <p>{t('note')}</p>
              </div>
              <div className={`${styles.list} ${styles.short}`}>
                {pads.length === 0 && <div>{t('none')}</div>}
                {pads.map(({ id }, index) => (
                  <div key={index}>
                    <span>{id}</span>
                    <span>OK</span>
                  </div>
                ))}
              </div>
              {pads.map(({ pressed, axes }, index) => (
                <fieldset key={index}>
                  <legend>{t('test', { number: index + 1 })}</legend>
                  <p>{t('pressed', { list: pressed.join(', ') || '-' })}</p>
                  <p>{t('axes', { list: axes.join('  ') })}</p>
                </fieldset>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
};
