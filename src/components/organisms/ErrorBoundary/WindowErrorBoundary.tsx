import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowErrorBoundary.module.scss';

import { logEvent } from '@/common/stores/eventLogStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppIdFromPid } from '@/common/utils/windowId';
import { Button } from '@/components/atoms/Button/Button';
import { DialogIcon } from '@/components/organisms/Dialog/MessageBox';
import { ErrorBoundary } from './ErrorBoundary';

interface WindowErrorBoundaryProps {
  windowId: string;
  appPid: string;
  children: React.ReactNode;
}

const CrashedApp: React.FC<{ windowId: string; program: string }> = ({ windowId, program }) => {
  const { t } = useTranslation();

  return (
    <div className={styles.crashed} role="alert">
      <div className={styles.message}>
        <DialogIcon kind="error" />
        <p>
          <strong>{t('appCrash.title', { program })}</strong>
          <br />
          {t('appCrash.message')}
        </p>
      </div>
      <Button onClick={() => useWindowsStore.getState().closeWindow(windowId)}>{t('appCrash.close')}</Button>
    </div>
  );
};

/** Une application qui plante n'emporte que sa fenêtre, jamais le bureau. */
export const WindowErrorBoundary: React.FC<WindowErrorBoundaryProps> = ({ windowId, appPid, children }) => (
  <ErrorBoundary
    // L'application ne peut plus répondre à « Voulez-vous enregistrer ? ».
    onError={() => {
      logEvent('application', 'error', 'Application Error', 1000, 'crash', { program: getAppIdFromPid(appPid) });
      useWindowsStore.getState().updateWindow(windowId, { beforeClose: undefined });
    }}
    fallback={<CrashedApp windowId={windowId} program={getAppIdFromPid(appPid)} />}
  >
    {children}
  </ErrorBoundary>
);
