import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';

interface ScriptPromptProps {
  windowId: string;
  message: string;
  value: string;
  onSubmit: (text: string) => void;
  onClose: () => void;
}

/** La question qu'une page pose avec `prompt()`. */
export const ScriptPrompt: React.FC<ScriptPromptProps> = ({ windowId, message, value, onSubmit, onClose }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'prompt' });
  const { t: common } = useTranslation('common', { keyPrefix: 'dialog' });
  const [text, setText] = useState(value);
  const submit = () => {
    onSubmit(text);
    onClose();
  };
  return (
    <Dialog windowId={windowId} title={t('title')} onClose={onClose} onEnter={submit}>
      <DialogPage isDialog size={[482, 101]}>
        <At box={[10, 11, 374]}>{t('script')}</At>
        <At box={[10, 32, 374, 29]}>{message}</At>
        <At box={[10, 68, 460, 21]}>
          <Input autoFocus aria-label={message} maxLength={60} value={text} onFocus={({ target }) => target.select()} onChange={({ target }) => setText(target.value)} />
        </At>
        <At box={[396, 11, 75, 23]}>
          <Button onClick={submit}>{common('ok')}</Button>
        </At>
        <At box={[396, 39, 75, 23]}>
          <Button onClick={onClose}>{common('cancel')}</Button>
        </At>
      </DialogPage>
    </Dialog>
  );
};
