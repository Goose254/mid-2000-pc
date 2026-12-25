import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSystemStore } from '@/common/stores/systemStore';
import { isSiteReachable } from '@/common/utils/site';
import ErrorIcon from '@/assets/icons/message-error.svg';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

/**
 * « Composant introuvable » : un fichier chargé à la demande n'est pas venu.
 * Soit le site a changé depuis l'ouverture de la page, et il faut la recharger ;
 * soit il ne répond plus, et la recharger la ferait disparaître.
 */
export const MissingFile: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'missingFile' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [problem, setProblem] = useState<'outdated' | 'offline' | null>(null);
  const icon = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    // Prise d'avance et gardée : sans connexion, l'icône du message ne viendrait plus.
    icon.current = new Image();
    icon.current.src = ErrorIcon;
    const handleMissing = async () => {
      const isOutdated = await isSiteReachable();
      if (isOutdated) useSystemStore.setState({ needsReload: true });
      setProblem(isOutdated ? 'outdated' : 'offline');
    };
    window.addEventListener('vite:preloadError', handleMissing);
    return () => window.removeEventListener('vite:preloadError', handleMissing);
  }, []);

  if (!problem) return null;
  const close = () => setProblem(null);
  const isOutdated = problem === 'outdated';
  return (
    <MessageBox
      title={t('title')}
      icon="error"
      message={t(problem)}
      confirmLabel={isOutdated ? t('reload') : tDialog('ok')}
      onConfirm={() => {
        close();
        if (isOutdated) useSystemStore.getState().requestRestart();
      }}
      cancelLabel={isOutdated ? tDialog('cancel') : undefined}
      onCancel={close}
    />
  );
};
