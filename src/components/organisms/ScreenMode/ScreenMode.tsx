import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './ScreenMode.module.scss';

import { isRemoteSession } from '@/common/network/link';
import { ColorDepth, isSupportedRate } from '@/common/screen/screenModes';
import { keepScreen, revertScreen, useScreenStore, useScreenTrialStore } from '@/common/screen/screenStore';
import { useCurrentScreen } from '@/common/screen/useCurrentScreen';
import { setScreenSize } from '@/common/screen/virtualScreen';
import QuestionIcon from '@/assets/icons/message-question.svg';
import { Button } from '@/components/atoms/Button/Button';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

/** Noir de l'écran qui change de mode. */
const SWITCH_MS = 500;

/** Niveaux de la palette VGA : noir, sombre, gris clair (le beige des fenêtres y tombe) et vif. */
const VGA = '0 0 0 .5 .5 .5 .5 .5 .75 .75 .75 .75 .75 .75 .75 1';
/** Niveaux gardés par composante : 32 ou 64 en 16 bits. */
const steps = (count: number): string => Array.from({ length: count }, (_, index) => index / (count - 1)).join(' ');
const FILTERS: [ColorDepth, red: string, green: string, blue: string][] = [
  [4, VGA, VGA, VGA],
  [16, steps(32), steps(64), steps(32)],
];

/** Réduit les couleurs de tout l'écran ; `index.css` choisit le filtre. */
const ColorFilters: React.FC = () => (
  <svg className={styles.filters} aria-hidden="true">
    {FILTERS.map(([bits, red, green, blue]) => (
      <filter key={bits} id={`screen-colors-${bits}`} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues={red} />
          <feFuncG type="discrete" tableValues={green} />
          <feFuncB type="discrete" tableValues={blue} />
        </feComponentTransfer>
      </filter>
    ))}
  </svg>
);

/** « Voulez-vous conserver ces paramètres ? » : sans réponse, l'écran d'avant revient. */
const Confirmation: React.FC<{ deadline: number }> = ({ deadline }) => {
  const { t } = useTranslation('common', { keyPrefix: 'screen' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [seconds, setSeconds] = useState(() => Math.ceil((deadline - Date.now()) / 1000));

  useEffect(() => {
    const timer = window.setInterval(() => {
      const left = Math.ceil((deadline - Date.now()) / 1000);
      if (left <= 0) revertScreen();
      else setSeconds(left);
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  return (
    <Dialog title={t('title')} onClose={revertScreen} onEnter={revertScreen}>
      <DialogPage isDialog size={[350, 93]}>
        <At box={[10, 11, 32, 32]}><img src={QuestionIcon} alt="" width={32} height={32} /></At>
        <At box={[50, 11, 286, 34]}>{t('keep')}</At>
        <At box={[10, 62, 206]}><span role="timer">{t('revert', { count: seconds })}</span></At>
        <At box={[220, 58, 54, 23]}><Button onClick={keepScreen}>{tDialog('yes')}</Button></At>
        <At box={[286, 58, 54, 23]}><Button data-autofocus="" onClick={revertScreen}>{tDialog('no')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};

interface ScreenModeProps {
  /** Windows affiche quelque chose : avant lui, chaque écran a sa propre taille. */
  isWindows: boolean;
  isDesktop: boolean;
}

/** Applique la résolution, les couleurs et la fréquence choisies à tout l'écran. */
export const ScreenMode: React.FC<ScreenModeProps> = ({ isWindows, isDesktop }) => {
  const { t } = useTranslation('common', { keyPrefix: 'screen' });
  const { size, bits } = useCurrentScreen();
  const refresh = useScreenStore((state) => state.settings.refresh);
  const trial = useScreenTrialStore((state) => state.trial);
  const isOn = isWindows && !isRemoteSession();
  const mode = isOn ? `${size?.width}x${size?.height}x${bits}@${refresh}` : null;
  const shown = useRef(mode);

  useLayoutEffect(() => {
    setScreenSize(isOn ? size : null);
    const { dataset } = document.documentElement;
    if (isOn && bits !== 32) dataset.colors = String(bits);
    else delete dataset.colors;
  }, [isOn, size, bits]);

  // Rien ne reste d'un ordinateur qu'on quitte.
  useEffect(() => () => setScreenSize(null), []);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = mode;
    if (before === null || mode === null || before === mode) return;
    const { dataset } = document.documentElement;
    dataset.screenOff = '';
    const timer = window.setTimeout(() => delete dataset.screenOff, SWITCH_MS);
    return () => {
      window.clearTimeout(timer);
      delete dataset.screenOff;
    };
  }, [mode]);

  return (
    <>
      <ColorFilters />
      {isDesktop && trial && <Confirmation deadline={trial.deadline} />}
      {isOn && !isSupportedRate(refresh) && (
        <div className={styles.outOfRange}>
          <div role="alert">
            <strong>{t('outOfRange')}</strong>
            <span>{t('frequencies', { horizontal: Math.round(((size?.height ?? 1024) * 1.05 * refresh) / 1000), vertical: refresh })}</span>
          </div>
        </div>
      )}
    </>
  );
};
