import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSystemStore } from '@/common/stores/systemStore';
import { siteState, SiteState } from '@/common/utils/site';
import ErrorIcon from '@/assets/icons/message-error.svg';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

/**
 * « Composant introuvable » : un fichier chargé à la demande n'est pas venu.
 * Recharger la page le ramène, que le site ait changé ou non ; sauf s'il ne
 * répond plus, car elle disparaîtrait.
 */
export const MissingFile: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'missingFile' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [problem, setProblem] = useState<SiteState | null>(null);
  const icon = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    // Prise d'avance et gardée : sans connexion, l'icône du message ne viendrait plus.
    icon.current = new Image();
    icon.current.src = ErrorIcon;
    const handleMissing = async () => {
      const state = await siteState();
      if (state !== 'offline') useSystemStore.setState({ needsReload: true });
      setProblem(state);
    };
    window.addEventListener('vite:preloadError', handleMissing);
    return () => window.removeEventListener('vite:preloadError', handleMissing);
  }, []);

  if (!problem) return null;
  const close = () => setProblem(null);
  const canReload = problem !== 'offline';
  return (
    <MessageBox
      title={t('title')}
      icon="error"
      message={t(problem)}
      confirmLabel={canReload ? t('reload') : tDialog('ok')}
      onConfirm={() => {
        close();
        if (canReload) useSystemStore.getState().requestRestart();
      }}
      cancelLabel={canReload ? tDialog('cancel') : undefined}
      onCancel={close}
    />
  );
};
