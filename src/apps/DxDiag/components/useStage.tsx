import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Scene, SceneName } from './Scene';

type Act = { kind: 'ask' | 'tell'; message: string; onEnd: (answer: boolean) => void } | { kind: 'show'; scene: SceneName; onEnd: (answer: boolean) => void };

export interface Stage {
  /** Question à « Oui » et « Non ». */
  ask: (message: string) => Promise<boolean>;
  tell: (message: string) => Promise<boolean>;
  /** Montre une scène ; `false` si on l'a interrompue. */
  show: (scene: SceneName) => Promise<boolean>;
}

/** Déroulement d'un test : chaque étape attend la fin de la précédente. */
export const useStage = (windowId: string): { stage: Stage; isBusy: boolean; content: React.ReactNode } => {
  const { t } = useTranslation('DxDiag');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [act, setAct] = useState<Act | null>(null);
  const stage = useRef<Stage>(null!);
  stage.current ??= {
    ask: (message) => new Promise((onEnd) => setAct({ kind: 'ask', message, onEnd })),
    tell: (message) => new Promise((onEnd) => setAct({ kind: 'tell', message, onEnd })),
    show: (scene) => new Promise((onEnd) => setAct({ kind: 'show', scene, onEnd })),
  };
  const end = (answer: boolean) => {
    setAct(null);
    act?.onEnd(answer);
  };

  const content =
    act?.kind === 'show' ? (
      <Scene windowId={windowId} name={act.scene} onEnd={end} />
    ) : act ? (
      <MessageBox
        key={act.message}
        windowId={windowId}
        title={t('title')}
        icon={act.kind === 'ask' ? 'question' : 'info'}
        message={act.message}
        confirmLabel={act.kind === 'ask' ? tDialog('yes') : tDialog('ok')}
        onConfirm={() => end(true)}
        {...(act.kind === 'ask' && { cancelLabel: tDialog('no'), onCancel: () => end(false) })}
      />
    ) : null;
  return { stage: stage.current, isBusy: act !== null, content };
};
