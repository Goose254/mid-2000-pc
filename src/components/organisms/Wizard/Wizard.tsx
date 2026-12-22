import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Wizard.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';

export interface WizardPage {
  title: string;
  subtitle?: string;
  content: React.ReactNode;
  /** Première et dernière pages : grand titre et bandeau bleu. */
  isCover?: boolean;
  /** « Suivant » est grisé tant que la page n'est pas remplie. */
  canGoOn?: boolean;
}

interface WizardProps {
  windowId: string;
  icon: string;
  pages: WizardPage[];
  onFinish: () => void;
}

/** Assistant de Windows XP : des pages, « Précédent », « Suivant » et « Terminer ». */
export const Wizard: React.FC<WizardProps> = ({ windowId, icon, pages, onFinish }) => {
  const { t } = useTranslation('common', { keyPrefix: 'wizard' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [index, setIndex] = useState(0);
  const { title, subtitle, content, isCover = false, canGoOn = true } = pages[index];
  const isLast = index === pages.length - 1;
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const goOn = () => {
    if (!canGoOn) return;
    if (!isLast) {
      setIndex(index + 1);
      return;
    }
    onFinish();
    close();
  };

  return (
    <form
      className={styles.wizard}
      onSubmit={(event) => {
        event.preventDefault();
        goOn();
      }}
      onKeyDown={(event) => event.key === 'Escape' && close()}
    >
      {isCover ? (
        <div className={`${styles.page} ${styles.cover}`}>
          <div className={styles.band}>
            <img src={icon} alt="" />
          </div>
          <div className={styles.body}>
            <h2>{title}</h2>
            {content}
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
          <div className={styles.body}>{content}</div>
        </div>
      )}
      <div className={styles.buttons}>
        <Button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          {t('back')}
        </Button>
        <Button key={index} type="submit" disabled={!canGoOn} autoFocus>
          {t(isLast ? 'finish' : 'next')}
        </Button>
        <Button type="button" onClick={close}>
          {tDialog('cancel')}
        </Button>
      </div>
    </form>
  );
};
