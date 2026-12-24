import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Wizard.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';

export interface WizardPage {
  title: string;
  subtitle?: string;
  /** Contenu ; une page qui travaille reçoit de quoi passer seule à la suivante. */
  content: React.ReactNode | ((goOn: () => void) => React.ReactNode);
  /** Image à gauche d'une page intérieure. */
  picture?: string;
  /** Première et dernière pages : grand titre et bandeau bleu. */
  isCover?: boolean;
  /** « Suivant » est grisé tant que la page n'est pas remplie. */
  canGoOn?: boolean;
  /** Travail en cours : ni « Précédent » ni « Suivant ». */
  isBusy?: boolean;
  /** Ce qui précède est fait : on ne revient plus en arrière, et il n'y a plus rien à annuler. */
  isDone?: boolean;
  /** « Suivant » ; `false` reste sur la page. */
  onNext?: () => boolean;
}

interface WizardProps {
  windowId: string;
  icon: string;
  /** Image de Windows XP pour le bandeau des couvertures. */
  picture?: string;
  /** Page de départ. */
  start?: number;
  pages: WizardPage[];
  onFinish: () => void;
  /** « Annuler » pendant le travail ; la fenêtre se ferme par défaut. */
  onCancel?: () => void;
}

/** Assistant de Windows XP : des pages, « Précédent », « Suivant » et « Terminer ». */
export const Wizard: React.FC<WizardProps> = ({ windowId, icon, picture, start = 0, pages, onFinish, onCancel }) => {
  const { t } = useTranslation('common', { keyPrefix: 'wizard' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [index, setIndex] = useState(start);
  const current = useRef(index);
  current.current = index;
  const { title, subtitle, content, picture: pagePicture, isCover = false, canGoOn = true, isBusy = false, isDone = false, onNext } = pages[index];
  const isLast = index === pages.length - 1;
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const cancel = isBusy && onCancel ? onCancel : close;
  /** « Précédent » saute les pages qui ne font que travailler. */
  const goBack = () => {
    let target = index - 1;
    while (target > start && pages[target].isBusy) target -= 1;
    setIndex(target);
  };
  const goOn = () => {
    if (!canGoOn || isBusy || (onNext && !onNext())) return;
    if (!isLast) {
      setIndex(index + 1);
      return;
    }
    onFinish();
    close();
  };
  const body = typeof content === 'function' ? content(() => current.current === index && setIndex(index + 1)) : content;

  return (
    <form
      className={styles.wizard}
      onSubmit={(event) => {
        event.preventDefault();
        goOn();
      }}
      onKeyDown={(event) => event.key === 'Escape' && cancel()}
    >
      {isCover ? (
        <div className={`${styles.page} ${styles.cover}`}>
          {picture ? (
            <img className={styles.picture} src={picture} alt="" />
          ) : (
            <div className={styles.band}>
              <img src={icon} alt="" />
            </div>
          )}
          <div className={styles.body}>
            <h2>{title}</h2>
            {body}
          </div>
        </div>
      ) : (
        <div className={styles.page}>
          <div className={styles.header}>
            <div>
              <strong>{title}</strong>
              {subtitle && <span>{subtitle}</span>}
            </div>
            <img src={icon} alt="" />
          </div>
          <div className={styles.inner}>
            {pagePicture && <img className={styles.picture} src={pagePicture} alt="" />}
            <div className={styles.body}>{body}</div>
          </div>
        </div>
      )}
      <div className={styles.buttons}>
        <Button type="button" disabled={index === 0 || index === start || isBusy || isDone} onClick={goBack}>
          {t('back')}
        </Button>
        <Button key={index} type="submit" disabled={!canGoOn || isBusy} autoFocus>
          {t(isLast ? 'finish' : 'next')}
        </Button>
        <Button type="button" disabled={isDone} onClick={cancel}>
          {tDialog('cancel')}
        </Button>
      </div>
    </form>
  );
};
