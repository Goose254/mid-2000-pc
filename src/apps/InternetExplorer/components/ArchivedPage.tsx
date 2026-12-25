import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import { guardHistory } from '@/common/utils/historyButtons';
import { useFrameHold } from '@/common/utils/useFrameHold';
import HtmlIcon from '@/assets/icons/html-file.svg';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { Copy, isAnswering, outsideAddress } from '../wayback';
import { SECURITY_LEVELS, useWebOptions } from '../webOptions';
import { YellowBar } from './YellowBar';

/** Rythme auquel on regarde si un lien a été suivi dans un cadre de la page. */
const GLANCE_MS = 500;
/** Au-delà, une page est bien venue ; en deçà, c'est peut-être un refus, que Windows met deux secondes à admettre. */
const REFUSAL_MS = 4000;

interface ArchivedPageProps {
  copy: Copy;
  title: string;
  /** Cachée tant que l'archive n'a pas dit l'avoir : sa page d'absence, moderne et en anglais, ne doit pas paraître. */
  isShown: boolean;
  /** Ceux de l'époque, publicités surtout, se chargent l'un après l'autre et retardent tout le reste : ils attendent qu'on les demande. */
  hasScripts?: boolean;
  onScripts: () => void;
  /** Une page vient d'arriver, celle-ci ou celle d'un lien suivi dedans ; sinon, un moment a passé. */
  onFollow: (isArrival: boolean) => void;
  /** L'archive refuse la connexion : le cadre montre l'erreur du vrai navigateur. */
  onRefusal: () => void;
}

/**
 * Vraie page d'époque, montrée par archive.org. Elle vient d'un autre site : le
 * navigateur ne dit rien de ce qui s'y passe, ni clic, ni touche, ni adresse.
 */
export const ArchivedPage: React.FC<ArchivedPageProps> = ({ copy, title, isShown, hasScripts, onScripts, onFollow, onRefusal }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'archive' });
  const frame = useRef<HTMLIFrameElement>(null);
  const [hasFrames, setHasFrames] = useState(false);
  const [openedAt] = useState(() => performance.now());
  /** Au niveau de sécurité « Haute », aucune page n'exécute de script. */
  const canHaveScripts = useWebOptions((state) => SECURITY_LEVELS[state.settings.security] !== 'high');
  const [isBarClosed, setIsBarClosed] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const isLimited = hasFrames || (!hasScripts && canHaveScripts);
  useFrameHold(frame);
  useEffect(guardHistory, []);

  const latest = useRef(onFollow);
  latest.current = onFollow;
  useEffect(() => {
    const timer = window.setInterval(() => latest.current(false), GLANCE_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    // Un clic dans la page ne se voit qu'au focus qu'elle prend : la fenêtre passe devant et les menus se ferment.
    const handleBlur = () =>
      window.setTimeout(() => {
        const element = frame.current;
        if (!element || document.activeElement !== element) return;
        element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      });
    // F5 pressé dans la page rechargerait tout le site, et le PC avec : le navigateur demande d'abord.
    const handleUnload = (event: BeforeUnloadEvent) => document.activeElement === frame.current && event.preventDefault();
    window.addEventListener('blur', handleBlur);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  const handleLoad = () => {
    setHasFrames((frame.current?.contentWindow?.length ?? 0) > 1);
    onFollow(true);
    if (performance.now() - openedAt < REFUSAL_MS) void isAnswering().then((isUp) => isUp || onRefusal());
  };

  return (
    <div className={`${styles.archive} ${isShown ? '' : styles.pending}`}>
      {/* Ce qui protège la simulation empêche aussi un cadre de changer la page de son voisin : un menu reste alors sans effet. */}
      {isLimited && !isBarClosed && (
        <YellowBar
          icon={HtmlIcon}
          text={t(hasFrames ? 'frames' : 'noScripts')}
          onOpen={(event) => {
            event.preventDefault();
            const { left, bottom } = event.currentTarget.getBoundingClientRect();
            setMenu({ x: event.clientX || left, y: event.clientY || bottom });
          }}
          onClose={() => setIsBarClosed(true)}
        />
      )}
      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <MenuItem label={t('allowScripts')} disabled={hasScripts || !canHaveScripts} onClick={onScripts} />
          <MenuItem label={t('openOutside')} onClick={() => window.open(outsideAddress(copy), '_blank', 'noopener,noreferrer')} />
        </ContextMenu>
      )}
      <iframe
        ref={frame}
        aria-label={title}
        src={copy.src}
        // Ni formulaire (un vieux mot de passe partirait pour de bon), ni téléchargement, ni fenêtre, ni page quittée.
        sandbox={`allow-same-origin${hasScripts && canHaveScripts ? ' allow-scripts' : ''}`}
        data-foreign=""
        onLoad={handleLoad}
      />
    </div>
  );
};
