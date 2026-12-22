import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './accessories.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { speak } from '@/common/stores/speechStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';

/** Texte d'un élément, ses morceaux séparés par des pauses. */
const textOf = (element: HTMLElement): string => element.innerText.replace(/\s*\n\s*/g, ', ').replace(/:, /g, ': ');

/** Nom d'un élément, tel que le lirait un lecteur d'écran. */
const nameOf = (element: HTMLElement): string => {
  const labelled = element.getAttribute('aria-label') ?? element.getAttribute('title') ?? element.closest('label')?.textContent;
  return (labelled ?? (element.matches('input, textarea, [data-select]') ? '' : textOf(element)) ?? '').trim().slice(0, 120);
};

const ROLES: [string, string][] = [
  ['textarea, [contenteditable="true"], input:not([type]), input[type="text"], input[type="password"], input[type="number"]', 'field'],
  ['input[type="checkbox"]', 'checkbox'],
  ['input[type="radio"]', 'radio'],
  ['select', 'list'],
  ['input[type="range"]', 'slider'],
  ['[role="menuitem"]', 'menuItem'],
  ['[role="tab"]', 'tab'],
  ['button', 'button'],
];

/** Narrateur (`narrator.exe`) : lit à haute voix ce qui reçoit le focus et ce qui est tapé. */
export const NarratorMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Accessories', { keyPrefix: 'narrator' });
  const [spoken, setSpoken] = useState('');
  const [announces, setAnnounces] = useState(true);
  const [readsTyping, setReadsTyping] = useState(false);
  const sayRef = useRef<(text: string) => void>(() => {});
  sayRef.current = (text) => {
    setSpoken(text);
    speak(text, i18n.language);
  };

  useEffect(() => {
    sayRef.current(t('hello'));
    return () => window.speechSynthesis?.cancel();
  }, [t]);

  useEffect(() => {
    if (!announces) return;
    const read = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement)) return;
      const role = ROLES.find(([selector]) => target.matches(selector))?.[1];
      const name = nameOf(target);
      if (role || name) sayRef.current([name, role && t(`role.${role}`)].filter(Boolean).join(', '));
    };
    window.addEventListener('focusin', read);
    return () => window.removeEventListener('focusin', read);
  }, [announces, t]);

  useEffect(() => {
    if (!readsTyping) return;
    const read = ({ key }: KeyboardEvent) => key.trim() && sayRef.current(key);
    window.addEventListener('keydown', read, true);
    return () => window.removeEventListener('keydown', read, true);
  }, [readsTyping]);

  return (
    <div className={styles.narrator}>
      <Checkbox label={t('announce')} checked={announces} onChange={({ target }) => setAnnounces(target.checked)} />
      <Checkbox label={t('typing')} checked={readsTyping} onChange={({ target }) => setReadsTyping(target.checked)} />
      <div>{t('spoken')}</div>
      <div className={styles.spoken}>{spoken}</div>
      <div>
        <Button onClick={() => void useAppsStore.getState().launchApp('sapi.cpl')}>{t('voice')}</Button>
        <Button onClick={() => useWindowsStore.getState().closeWindow(windowId)}>{t('exit')}</Button>
      </div>
    </div>
  );
};
