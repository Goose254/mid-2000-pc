import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useNetworkStore } from '@/common/stores/networkStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import type { Machine } from '../machine';

/** Adresse de cet ordinateur sur le réseau local, la même que dans « État de Connexion ». */
const LAN_ADDRESS = '192.168.1.10';
const DEFAULT_PORT = '2502';

interface DirectPlayTestProps {
  windowId: string;
  providers: Machine['providers'];
  /** `true` : une session a été ouverte puis fermée ; `false` : test abandonné. */
  onEnd: (isComplete: boolean) => void;
}

/** « Tester DirectPlay » : une session de conversation, qu'on est seul à rejoindre. */
export const DirectPlayTest: React.FC<DirectPlayTestProps> = ({ windowId, providers, onEnd }) => {
  const { t } = useTranslation('DxDiag');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const isLanEnabled = useNetworkStore((state) => state.settings.isLanEnabled);
  const [step, setStep] = useState<'settings' | 'sessions' | 'chat'>('settings');
  const [user, setUser] = useState(t('play.defaultUser'));
  const [session, setSession] = useState(t('play.defaultSession'));
  const [provider, setProvider] = useState('tcp');
  const [port, setPort] = useState(DEFAULT_PORT);
  const [isCreating, setCreating] = useState(true);
  const [warning, setWarning] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const logRef = useRef<HTMLTextAreaElement>(null);

  const start = () => {
    if (!user.trim()) setWarning(t('play.noUser'));
    else if (isCreating && !session.trim()) setWarning(t('play.noSession'));
    else if (!isCreating) setStep('sessions');
    else {
      setLines([...(provider === 'tcp' ? [t('play.created', { address: `${isLanEnabled ? LAN_ADDRESS : '127.0.0.1'}:${port || DEFAULT_PORT}` })] : []), t('play.joined', { name: user })]);
      setStep('chat');
    }
    return false;
  };
  const send = () => {
    if (!message.trim()) return;
    setLines([...lines, `<${user}> ${message}`]);
    setMessage('');
    requestAnimationFrame(() => logRef.current?.scrollTo(0, logRef.current.scrollHeight));
  };

  if (step === 'chat') {
    return (
      <Dialog windowId={windowId} title={t('play.chat')} onClose={() => onEnd(true)} onEnter={send}>
        <DialogPage size={[398, 384]}>
          <At box={[10, 11, 376, 44]}>{t('play.chatIntro')}</At>
          <At box={[10, 62, 376, 245]}>
            <textarea ref={logRef} readOnly aria-label={t('play.chat')} value={lines.join('\n')} />
          </At>
          <At box={[10, 312, 290, 23]}>
            <Input data-autofocus="" aria-label={t('play.send')} value={message} onChange={({ target }) => setMessage(target.value)} />
          </At>
          <At box={[312, 312, 75, 23]}>
            <Button disabled={!message.trim()} onClick={send}>
              {t('play.send')}
            </Button>
          </At>
          <At box={[160, 349, 75, 23]}>
            <Button onClick={() => onEnd(true)}>{t('play.close')}</Button>
          </At>
        </DialogPage>
      </Dialog>
    );
  }
  if (step === 'sessions') {
    return (
      <Dialog windowId={windowId} title={t('play.list')} onClose={() => onEnd(false)}>
        <DialogPage size={[360, 292]}>
          <At box={[10, 11, 339, 42]}>{t('play.listIntro')}</At>
          <At box={[10, 60, 339, 60]}>{t('play.noneFound')}</At>
          <At box={[10, 127, 339, 115]}>
            <DetailsList label={t('play.list')} columns={[{}]} rows={[]} selected={null} onSelect={() => undefined} />
          </At>
          <At box={[93, 258, 75, 23]}>
            <Button disabled>{t('play.joinButton')}</Button>
          </At>
          <At box={[192, 258, 75, 23]}>
            <Button onClick={() => onEnd(false)}>{tDialog('cancel')}</Button>
          </At>
        </DialogPage>
      </Dialog>
    );
  }
  return (
    <>
      <PageDialog windowId={windowId} title={t('play.title')} size={[417, 263]} ok={[129, 228]} cancel={[228, 228]} onSubmit={start} onClose={() => onEnd(false)}>
        <At box={[10, 11, 396, 26]}>{t('play.intro')}</At>
        <At box={[10, 42, 122, 13]}>{t('play.user')}</At>
        <At box={[134, 37, 273, 23]}>
          <Input aria-label={t('play.user')} value={user} onChange={({ target }) => setUser(target.value)} />
        </At>
        <At box={[10, 89, 122, 13]}>{t('play.provider')}</At>
        <At box={[134, 65, 273, 65]}>
          <DetailsList label={t('play.provider')} columns={[{}]} rows={providers.map(({ id, cells }) => ({ id, cells: [cells[0]] }))} selected={provider} onSelect={setProvider} />
        </At>
        {provider === 'tcp' && (
          <>
            <At box={[10, 141, 122, 13]}>{t('play.port')}</At>
            <At box={[134, 136, 60, 23]}>
              <Input aria-label={t('play.port')} inputMode="numeric" maxLength={5} value={port} onChange={({ target }) => setPort(target.value.replace(/\D/g, ''))} />
            </At>
          </>
        )}
        <At box={[10, 179, 166, 16]}>
          <Radio name="session" label={t('play.create')} checked={isCreating} onChange={() => setCreating(true)} />
        </At>
        <At box={[178, 176, 228, 23]}>
          <Input aria-label={t('play.create')} disabled={!isCreating} value={session} onChange={({ target }) => setSession(target.value)} />
        </At>
        <At box={[10, 203, 180, 16]}>
          <Radio name="session" label={t('play.join')} checked={!isCreating} onChange={() => setCreating(false)} />
        </At>
      </PageDialog>
      {warning && <MessageBox windowId={windowId} title={t('title')} icon="warning" message={warning} confirmLabel={tDialog('ok')} onConfirm={() => setWarning(null)} />}
    </>
  );
};
