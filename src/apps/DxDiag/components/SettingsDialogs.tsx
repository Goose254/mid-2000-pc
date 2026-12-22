import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { isValidRefresh, NO_VOICE_TEST, useDxDiagStore } from '../settings';

/** « Remplacer... » : fréquence imposée à DirectDraw. */
export const RefreshDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('DxDiag');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { settings, change } = useDxDiagStore();
  const [isOverridden, setOverridden] = useState(settings.refresh !== null);
  const [value, setValue] = useState(String(settings.refresh ?? ''));
  const [isInvalid, setInvalid] = useState(false);
  const submit = () => {
    if (isOverridden && !isValidRefresh(value)) {
      setInvalid(true);
      return false;
    }
    change({ refresh: isOverridden ? Number(value) : null });
  };
  return (
    <>
      <PageDialog windowId={windowId} title={t('refresh.title')} size={[272, 271]} ok={[52, 237]} cancel={[152, 237]} onSubmit={submit} onClose={onClose}>
        <PageGroup box={[10, 11, 250, 99]} label={t('refresh.group')}>
          <At box={[26, 36, 120, 16]}>
            <Radio name="refresh" label={t('refresh.default')} checked={!isOverridden} onChange={() => setOverridden(false)} />
          </At>
          <At box={[26, 73, 146, 16]}>
            <Radio name="refresh" label={t('refresh.override')} checked={isOverridden} onChange={() => setOverridden(true)} />
          </At>
          <At box={[174, 70, 60, 23]}>
            <Input aria-label={t('refresh.override')} disabled={!isOverridden} maxLength={3} value={value} onChange={({ target }) => setValue(target.value)} />
          </At>
        </PageGroup>
        <At box={[10, 117, 250, 50]}>{t('refresh.warning')}</At>
        <At box={[10, 164, 250, 65]}>{t('refresh.help')}</At>
      </PageDialog>
      {isInvalid && <MessageBox windowId={windowId} title={t('title')} icon="warning" message={t('refresh.invalid')} confirmLabel={tDialog('ok')} onConfirm={() => setInvalid(false)} />}
    </>
  );
};

type Question = 'clear' | 'bypass' | 'unable';

/** « Options DirectPlay Voice » : ce que l'Assistant a mesuré. */
export const VoiceDialog: React.FC<{ windowId: string; hasSound: boolean; onRunWizard: () => Promise<boolean>; onClose: () => void }> = ({ windowId, hasSound, onRunWizard, onClose }) => {
  const { t } = useTranslation('DxDiag');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { settings, change } = useDxDiagStore();
  const [question, setQuestion] = useState<Question | null>(null);
  const [isRunning, setRunning] = useState(false);

  const setAll = (result: 'passed' | 'failed') => change({ voice: { full: result, half: result, mic: result } });
  const run = async () => {
    setRunning(true);
    setAll(hasSound && (await onRunWizard()) ? 'passed' : 'failed');
    setRunning(false);
  };
  const answer = (isYes: boolean) => {
    if (question === 'unable') setQuestion(null);
    else if (!isYes) setQuestion(question === 'clear' ? 'bypass' : 'unable');
    else {
      if (question === 'clear') change({ voice: NO_VOICE_TEST });
      else setAll('passed');
      setQuestion(null);
    }
  };
  return (
    <>
      <Dialog windowId={windowId} title={t('voice.title')} onClose={onClose} onEnter={onClose}>
        <DialogPage size={[340, 176]}>
          <PageGroup box={[10, 11, 320, 122]} label={t('voice.group')}>
            {(['full', 'half', 'mic'] as const).map((key, index) => (
              <React.Fragment key={key}>
                <At box={[21, 29 + index * 18, 160, 13]}>{t(`voice.${key}`)}</At>
                <At box={[188, 29 + index * 18, 129, 13]}>{t(`voice.${settings.voice[key]}`)}</At>
              </React.Fragment>
            ))}
            <At box={[30, 93, 135, 23]}>
              <Button disabled={isRunning} onClick={() => void run()}>
                {t('voice.wizard')}
              </Button>
            </At>
            <At box={[180, 93, 135, 23]}>
              <Button disabled={isRunning} onClick={() => setQuestion(settings.voice.full === 'notRun' ? 'bypass' : 'clear')}>
                {t('voice.troubleshoot')}
              </Button>
            </At>
          </PageGroup>
          <At box={[255, 145, 75, 23]}>
            <Button onClick={onClose}>{tDialog('ok')}</Button>
          </At>
        </DialogPage>
      </Dialog>
      {question && (
        <MessageBox
          key={question}
          windowId={windowId}
          title={t('title')}
          icon={question === 'unable' ? 'info' : 'question'}
          message={t(`voice.${question}`)}
          confirmLabel={question === 'unable' ? tDialog('ok') : tDialog('yes')}
          onConfirm={() => answer(true)}
          {...(question !== 'unable' && { cancelLabel: tDialog('no'), onCancel: () => answer(false) })}
        />
      )}
    </>
  );
};
