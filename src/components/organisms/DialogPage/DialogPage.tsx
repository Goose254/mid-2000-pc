import React, { createContext, useContext } from 'react';
import styles from './DialogPage.module.scss';

/** Position et taille en pixels : gauche, haut, largeur et, pour un contrôle, hauteur. */
export type Box = [x: number, y: number, width: number, height?: number];

/** Coin du groupe où l'on se trouve : tout se place par rapport à la page. */
const Origin = createContext<readonly [number, number]>([0, 0]);

interface DialogPageProps {
  size: [width: number, height: number];
  /** Boîte à part, écrite en Microsoft Sans Serif. */
  isDialog?: boolean;
  children: React.ReactNode;
}

/**
 * Page d'une boîte de dialogue, placée au pixel près : les positions sont celles
 * des ressources de Windows XP, lues sur le CD. `PropertySheet` et `Dialog` lui
 * laissent toute leur surface.
 */
export const DialogPage: React.FC<DialogPageProps> = ({ size: [width, height], isDialog = false, children }) => (
  <div data-page="" className={isDialog ? `${styles.page} ${styles.sansSerif}` : styles.page} style={{ width, height }}>
    {children}
  </div>
);

interface AtProps {
  box: Box;
  className?: string;
  /** Case ou bouton radio posé sur le bord d'un cadre, dont il tient lieu de titre. */
  isFrameTitle?: boolean;
  children?: React.ReactNode;
}

/** Texte, image ou contrôle à sa place dans la page ; un contrôle remplit son cadre. */
export const At: React.FC<AtProps> = ({ box: [x, y, width, height], className = '', isFrameTitle, children }) => {
  const [left, top] = useContext(Origin);
  return (
    <div className={`${styles.at} ${isFrameTitle ? styles.frameTitle : ''} ${className}`} style={{ left: x - left, top: y - top, width, height }}>
      {children}
    </div>
  );
};

/** Cadre à titre bleu ; ce qu'il contient garde des positions comptées depuis la page. */
export const PageGroup: React.FC<AtProps & { label: string }> = ({ box, label, children }) => {
  const [x, y, width, height] = box;
  const [left, top] = useContext(Origin);
  return (
    <div role="group" aria-label={label} className={styles.group} style={{ left: x - left, top: y - top, width, height }}>
      <fieldset aria-hidden="true">
        <legend>{label}</legend>
      </fieldset>
      <Origin.Provider value={[x, y]}>{children}</Origin.Provider>
    </div>
  );
};

/** Lien bleu souligné des boîtes de Windows XP. Pas un bouton : il doit pouvoir passer à la ligne avec la phrase. */
export const PageLink: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <span
    role="link"
    tabIndex={0}
    className={styles.link}
    onClick={onClick}
    onKeyDown={(event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      event.stopPropagation();
      onClick();
    }}
  >
    {children}
  </span>
);
