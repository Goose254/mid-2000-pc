import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import KeyboardIcon from '@/assets/icons/on-screen-keyboard.svg';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';

export type TypingMode = 'click' | 'hover' | 'scan';

export interface TypingSettings {
  typing: TypingMode;
  /** Attente du pointeur sur une touche, et temps passé sur chacune pendant le balayage, en secondes. */
  hoverDelay: number;
  scanDelay: number;
  /** Touche du vrai clavier qui arrête le balayage. */
  scanKey: string;
}

const DELAYS = [0.5, 1, 1.5, 2, 2.5, 3];
const SCAN_KEYS = [' ', 'Enter', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F12'];

interface DialogProps {
  windowId: string;
  onClose: () => void;
}

/** « Mode de saisie ». */
export const TypingDialog: React.FC<DialogProps & { settings: TypingSettings; onSubmit: (settings: TypingSettings) => void }> = ({ windowId, settings, onSubmit, onClose }) => {
  const { t, i18n } = useTranslation('Accessories', { keyPrefix: 'osk' });
  const [draft, setDraft] = useState(settings);
  const [showsOptions, setShowsOptions] = useState(false);
  const delay = (name: 'hoverDelay' | 'scanDelay', label: string, isEnabled: boolean) => (
    <Select value={draft[name]} aria-label={label} disabled={!isEnabled} onChange={({ target }) => setDraft({ ...draft, [name]: Number(target.value) })}>
      {DELAYS.map((value) => <option key={value} value={value}>{t('seconds', { value: value.toLocaleString(i18n.language, { minimumFractionDigits: 2 }) })}</option>)}
    </Select>
  );
  const mode = (typing: TypingMode, label: string) => <Radio name="typing" label={label} checked={draft.typing === typing} onChange={() => setDraft({ ...draft, typing })} />;
  return (
    <PageDialog windowId={windowId} title={t('typingTitle')} size={[334, 210]} ok={[154, 176]} cancel={[248, 176]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <PageGroup box={[10, 41, 310, 52]} label="">{null}</PageGroup>
      <PageGroup box={[10, 102, 310, 52]} label="">{null}</PageGroup>
      <At box={[24, 13, 255, 16]}>{mode('click', t('byClick'))}</At>
      <At box={[24, 41, 180, 16]} isFrameTitle>{mode('hover', t('byHover'))}</At>
      <At box={[24, 65, 117]}>{t('hoverDelay')}</At>
      <At box={[142, 62, 116, 21]}>{delay('hoverDelay', t('hoverDelay'), draft.typing === 'hover')}</At>
      <At box={[24, 102, 260, 16]} isFrameTitle>{mode('scan', t('byScan'))}</At>
      <At box={[24, 120, 72]}>{t('scanDelay')}</At>
      <At box={[100, 124, 116, 21]}>{delay('scanDelay', t('scanDelay'), draft.typing === 'scan')}</At>
      <At box={[238, 124, 75, 23]}><Button disabled={draft.typing !== 'scan'} onClick={() => setShowsOptions(true)}>{t('advanced')}</Button></At>
      {showsOptions && (
        <ScanDialog windowId={windowId} scanKey={draft.scanKey} onSubmit={(scanKey) => setDraft({ ...draft, scanKey })} onClose={() => setShowsOptions(false)} />
      )}
    </PageDialog>
  );
};

/** « Options d'analyse » : la touche qui choisit. */
const ScanDialog: React.FC<DialogProps & { scanKey: string; onSubmit: (key: string) => void }> = ({ scanKey, onSubmit, ...dialog }) => {
  const { t } = useTranslation('Accessories', { keyPrefix: 'osk' });
  const [key, setKey] = useState(scanKey);
  return (
    <PageDialog {...dialog} title={t('scanTitle')} size={[298, 122]} ok={[132, 88]} cancel={[213, 88]} onSubmit={() => onSubmit(key)}>
      <At box={[10, 11, 278, 16]}><Checkbox label={t('scanPort')} checked={false} disabled onChange={() => undefined} /></At>
      <At box={[10, 36, 120, 16]}><Checkbox label={t('scanKey')} checked onChange={() => undefined} /></At>
      <At box={[134, 34, 82, 21]}>
        <Select value={key} aria-label={t('scanKey')} onChange={({ target }) => setKey(target.value)}>
          {SCAN_KEYS.map((name) => <option key={name} value={name}>{name === ' ' ? t('space') : name === 'Enter' ? t('enter') : name}</option>)}
        </Select>
      </At>
    </PageDialog>
  );
};

/** « À propos du Clavier visuel ». */
export const KeyboardAbout: React.FC<DialogProps> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Accessories', { keyPrefix: 'osk' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  return (
    <Dialog windowId={windowId} title={t('aboutTitle')} onClose={onClose} onEnter={onClose}>
      <DialogPage size={[429, 249]}>
        <At box={[10, 11, 32, 32]}><img src={KeyboardIcon} width={32} height={32} alt="" /></At>
        <At box={[63, 16, 300]}>{t('name')}</At>
        <At box={[63, 32, 300]}>{t('version')}</At>
        <At box={[63, 54, 300]}>Copyright © 1998-2001 Microsoft Corporation</At>
        <At box={[63, 81, 358]}>{t('purpose')}</At>
        <At box={[63, 135, 358]}>{t('madentec')}</At>
        <At box={[350, 210, 75, 23]}><Button data-autofocus="" onClick={onClose}>{tDialog('ok')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};

/** Avertissement montré à l'ouverture. */
export const KeyboardNotice: React.FC<{ windowId: string; onClose: (isHidden: boolean) => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Accessories', { keyPrefix: 'osk' });
  const { t: tCommon } = useTranslation();
  const [isHidden, setIsHidden] = useState(false);
  const close = () => onClose(isHidden);
  return (
    <Dialog windowId={windowId} title={tCommon('apps.onScreenKeyboard')} onClose={close} onEnter={close}>
      <DialogPage size={[460, 159]}>
        <At box={[10, 13, 32, 32]}><img src={KeyboardIcon} width={32} height={32} alt="" /></At>
        <At box={[54, 15, 398]}>{t('notice')}</At>
        <At box={[54, 70, 398]}>{t('noticeMore')}</At>
        <At box={[54, 129, 240, 16]}><Checkbox label={t('hideNotice')} checked={isHidden} onChange={({ target }) => setIsHidden(target.checked)} /></At>
        <At box={[344, 124, 75, 23]}><Button data-autofocus="" onClick={close}>{tCommon('dialog.ok')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};
