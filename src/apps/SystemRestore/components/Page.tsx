import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './systemRestore.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { Button } from '@/components/atoms/Button/Button';
import HelpPicture from '@/assets/panels/rstrui-help.gif';
import { keyOf } from '../mnemonic';

/** Texte dont la lettre soulignée est écrite `&S` ; la touche Alt et cette lettre l'activent. */
export const Mnemonic: React.FC<{ text: string }> = ({ text }) => {
  const [before, after] = text.split('&');
  return after === undefined ? text : <>{before}<u>{after[0]}</u>{after.slice(1)}</>;
};

export interface PageButton {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  isDefault?: boolean;
}

interface PageProps {
  title: string;
  /** Coche ou croix devant le titre d'un résultat. */
  icon?: string;
  instruction?: string;
  buttons: PageButton[];
  children: React.ReactNode;
}

/** Page de l'assistant : bandeau bleu, contenu, puis la rangée de boutons. */
export const Page: React.FC<PageProps> = ({ title, icon, instruction, buttons, children }) => {
  const { t } = useTranslation('SystemRestore');
  return (
    <>
      <header className={styles.header}>
        {icon && <img src={icon} alt="" />}
        <h1>{title}</h1>
        {buttons.length > 0 && (
          <button type="button" className={styles.help} onClick={() => openHelp('maintenance')}>
            <img src={HelpPicture} alt="" />
            <span>{t('help')}</span>
          </button>
        )}
      </header>
      <div className={styles.content}>{children}</div>
      <footer className={styles.footer}>
        <span>{instruction}</span>
        {buttons.map(({ label, onClick, disabled, isDefault }) => (
          <Button key={label} accessKey={keyOf(label)} disabled={disabled} autoFocus={isDefault} data-autofocus={isDefault ? '' : undefined} onClick={onClick}>
            <span className="pixel-center"><Mnemonic text={label} /></span>
          </Button>
        ))}
      </footer>
    </>
  );
};
