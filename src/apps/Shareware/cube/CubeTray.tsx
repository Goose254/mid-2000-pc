import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { tried } from '@/common/tips/triedStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { TrayIcon } from '@/components/organisms/Taskbar/TrayIcon';
import { sharewareOf } from '../catalog';
import type { Cube } from './cube';
import { DESKS } from './motion';

/** Le cube, avec le numéro du bureau où l'on est. */
const numbered = (desk: number): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 0l7.500 3.700v8.600L8 16 .5 12.300V3.700z" fill="#fff"/><path d="M8 1l6.500 3.200v7.600L8 15l-6.500-3.200V4.200z" fill="#2f7fe6"/><path d="M8 1l6.500 3.200L8 7.400 1.500 4.200z" fill="#8cc0ff"/><text x="8" y="12.600" font-family="Tahoma,sans-serif" font-weight="bold" font-size="11" text-anchor="middle" fill="#fff" stroke="#0b2f80" stroke-width="1.800" paint-order="stroke">${desk + 1}</text></svg>`
  )}`;

/** Icône près de l'horloge : un clic, et on voit le carton en entier. */
export const CubeTray: React.FC<{ cube: Cube; onQuit: () => void }> = ({ cube, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'cube' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const current = cube.useState((state) => state.desk);
  const [isAbout, setIsAbout] = useState(false);
  const desks = Array.from({ length: DESKS }, (_, desk) => desk);
  const look = () => {
    cube.look();
    tried('cube-voir');
  };
  return (
    <>
      <TrayIcon
        id="cube"
        icon={numbered(current)}
        title={t('tray', { desk: current + 1 })}
        onOpen={look}
        onClick={look}
        menu={
          <>
            {desks.map((desk) => (
              <MenuItem key={desk} label={t('desk', { desk: desk + 1 })} mark={desk === current && 'bullet'} onClick={() => cube.goTo(desk)} />
            ))}
            <MenuSeparator />
            <MenuItem label={t('look')} primary onClick={look} />
            <MenuItem label={t('carry')}>
              <FloatingMenu>
                {desks.map((desk) => (
                  <MenuItem key={desk} label={t('desk', { desk: desk + 1 })} disabled={desk === current} onClick={() => cube.carryActive(desk - current)} />
                ))}
              </FloatingMenu>
            </MenuItem>
            <MenuSeparator />
            <MenuItem label={t('about')} onClick={() => setIsAbout(true)} />
            <MenuItem label={t('quit')} onClick={onQuit} />
          </>
        }
      />
      {isAbout && <MessageBox title={t('about')} icon="info" message={t('aboutText', { version: sharewareOf('cube').version })} confirmLabel={tDialog('ok')} onConfirm={() => setIsAbout(false)} />}
    </>
  );
};
