import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './stylePatcher.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { useSystemStore } from '@/common/stores/systemStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { isPatched, keepUnrecognized, patchSignatures, restoreFromDisc, restoreSignatures, UXTHEME, useSignatureStore, UXTHEME_VERSION } from '@/common/visualStyles/visualStyles';
import { Button } from '@/components/atoms/Button/Button';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

type Step = 'protection' | 'reasons' | 'wrongDisc' | 'keep' | 'restart';

/** Modifie `uxtheme.dll` ; la Protection de fichiers Windows s'en aperçoit et réclame l'original. */
export const StylePatcherWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('StylePatcher');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [step, setStep] = useState<Step | null>(null);
  const isChanged = useFsStore(() => isPatched());
  const isChecked = useSignatureStore((state) => state.isChecked);
  const disc = t('wfp.disc');
  const goTo = (next: Step | null) => () => setStep(next);
  const state = isChanged ? (isChecked ? 'pending' : 'patched') : isChecked ? 'original' : 'pendingOriginal';

  return (
    <div className={styles.patcher}>
      <p>{t('intro')}</p>
      <dl>
        <dt>{t('file')}</dt>
        <dd>{UXTHEME}</dd>
        <dt>{t('version')}</dt>
        <dd>{UXTHEME_VERSION}</dd>
        <dt>{t('state')}</dt>
        <dd>{t(state)}</dd>
      </dl>
      <p>{t('backup')}</p>
      <div className={styles.buttons}>
        {isChanged ? (
          <Button
            onClick={() => {
              restoreSignatures();
              setStep('restart');
            }}
          >
            {t('restore')}
          </Button>
        ) : (
          <Button
            onClick={() => {
              patchSignatures();
              setStep('protection');
            }}
          >
            {t('patch')}
          </Button>
        )}
        <Button onClick={() => useWindowsStore.getState().closeWindow(windowId)}>{t('exit')}</Button>
      </div>

      {step === 'protection' && (
        <MessageBox
          windowId={windowId}
          title={t('wfp.title')}
          icon="warning"
          message={`${t('wfp.replaced')}\n\n${t('wfp.insert', { disc })}`}
          confirmLabel={t('wfp.retry')}
          onConfirm={() => setStep(restoreFromDisc() ? null : 'wrongDisc')}
          denyLabel={t('wfp.info')}
          onDeny={goTo('reasons')}
          cancelLabel={t('wfp.cancel')}
          onCancel={goTo('keep')}
        />
      )}
      {(step === 'reasons' || step === 'wrongDisc') && (
        <MessageBox
          windowId={windowId}
          title={t('wfp.title')}
          icon={step === 'reasons' ? 'info' : 'error'}
          message={t(step === 'reasons' ? 'wfp.reasons' : 'wfp.wrong', { disc })}
          confirmLabel={tDialog('ok')}
          onConfirm={goTo('protection')}
        />
      )}
      {step === 'keep' && (
        <MessageBox
          windowId={windowId}
          title={t('wfp.title')}
          icon="warning"
          message={t('wfp.keep')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            const { users, currentUserId } = useUsersStore.getState();
            keepUnrecognized(users.find(({ id }) => id === currentUserId)?.name ?? '');
            setStep('restart');
          }}
          cancelLabel={tDialog('no')}
          onCancel={goTo('protection')}
        />
      )}
      {step === 'restart' && (
        <MessageBox
          windowId={windowId}
          title={t('restart.title')}
          icon="question"
          message={t('restart.question')}
          confirmLabel={tDialog('yes')}
          onConfirm={() => {
            setStep(null);
            useSystemStore.getState().requestRestart();
          }}
          cancelLabel={tDialog('no')}
          onCancel={goTo(null)}
        />
      )}
    </div>
  );
};
