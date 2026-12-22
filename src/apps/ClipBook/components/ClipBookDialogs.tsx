import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './clipbook.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { isValidPageName } from '../album';

interface DialogProps {
  windowId: string;
  onClose: () => void;
}

/** « Coller » : donne un nom à la page. */
export const PasteDialog: React.FC<DialogProps & { onPaste: (name: string, isShared: boolean) => void }> = ({ windowId, onPaste, onClose }) => {
  const { t } = useTranslation('ClipBook');
  const [name, setName] = useState('');
  const [isShared, setIsShared] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  return (
    <>
      <PageDialog
        windowId={windowId}
        title={t('paste.title')}
        size={[360, 107]}
        ok={[278, 11]}
        cancel={[278, 41]}
        isValid={name.trim() !== ''}
        onSubmit={() => {
          if (isValidPageName(name)) onPaste(name.trim(), isShared);
          else setIsRefused(true);
          return false;
        }}
        onClose={onClose}
      >
        <At box={[8, 13, 88]}>{t('pageName')}</At>
        <At box={[98, 10, 172, 20]}>
          <Input data-autofocus="" aria-label={t('pageName')} value={name} maxLength={47} onChange={({ target }) => setName(target.value)} />
        </At>
        <At box={[98, 50, 180, 16]}>
          <Checkbox label={t('paste.share')} checked={isShared} onChange={({ target }) => setIsShared(target.checked)} />
        </At>
      </PageDialog>
      {isRefused && <MessageBox windowId={windowId} title={t('title')} icon="warning" message={t('badName')} confirmLabel="OK" onConfirm={() => setIsRefused(false)} />}
    </>
  );
};

/** « Partage d'une page de l'Album ». Personne ne viendra la chercher : seule la main sur son icône change. */
export const ShareDialog: React.FC<DialogProps & { name: string; onShare: () => void }> = ({ windowId, name, onShare, onClose }) => {
  const { t } = useTranslation('ClipBook', { keyPrefix: 'share' });
  const [starts, setStarts] = useState(false);
  const [minimizes, setMinimizes] = useState(false);
  const share = () => {
    onShare();
    onClose();
  };
  return (
    <Dialog windowId={windowId} title={t('title')} onEnter={share} onClose={onClose}>
      <div data-page="" className={styles.dialog}>
        <DialogPage size={[322, 122]}>
          <At box={[8, 15, 88]}>{t('name')}</At>
          <At box={[98, 15, 128]}>{name}</At>
          <PageGroup box={[8, 32, 218, 83]} label={t('options')}>
            <At box={[15, 58, 206, 16]}>
              <Checkbox label={t('starts')} checked={starts} onChange={({ target }) => setStarts(target.checked)} />
            </At>
            <At box={[15, 81, 206, 16]}>
              <Checkbox label={t('minimizes')} checked={minimizes} disabled={!starts} onChange={({ target }) => setMinimizes(target.checked)} />
            </At>
          </PageGroup>
          <At box={[232, 10, 82, 23]}>
            <Button data-autofocus="" onClick={share}>
              OK
            </Button>
          </At>
          <At box={[232, 37, 82, 23]}>
            <Button onClick={onClose}>{t('cancel')}</Button>
          </At>
          <At box={[232, 93, 82, 23]}>
            <Button disabled>{t('permissions')}</Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};

/** Le temps que l'autre ordinateur ne réponde pas. */
const CONNECTION_MS = 2500;

/** « Sélectionner un ordinateur » : aucun ordinateur du réseau ne partage son Album. */
export const ConnectDialog: React.FC<DialogProps & { onStatus: (text: string | null) => void }> = ({ windowId, onStatus, onClose }) => {
  const { t } = useTranslation('ClipBook');
  const [name, setName] = useState('');
  const [step, setStep] = useState<'name' | 'connecting' | 'failed'>('name');
  useEffect(() => {
    if (step !== 'connecting') return;
    onStatus(t('connecting'));
    const timer = setTimeout(() => setStep('failed'), CONNECTION_MS);
    return () => {
      clearTimeout(timer);
      onStatus(null);
    };
  }, [step, onStatus, t]);
  if (step === 'failed') return <MessageBox windowId={windowId} title={t('title')} icon="error" message={t('notConnected')} confirmLabel="OK" onConfirm={onClose} />;
  return (
    <PageDialog
      windowId={windowId}
      title={t('connect.title')}
      size={[376, 76]}
      ok={[292, 8]}
      cancel={[292, 37]}
      isValid={name.trim() !== '' && step === 'name'}
      onSubmit={() => {
        setStep('connecting');
        return false;
      }}
      onClose={onClose}
    >
      <At box={[8, 21, 108]}>{t('connect.name')}</At>
      <At box={[117, 18, 168, 20]}>
        <Input data-autofocus="" aria-label={t('connect.name')} value={name} disabled={step !== 'name'} onChange={({ target }) => setName(target.value)} />
      </At>
    </PageDialog>
  );
};
