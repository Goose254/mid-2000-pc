import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './mail.module.scss';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { fileIconSet, formatDiskSize, pickIcon } from '@/apps/Explorer/model';
import { useComputers } from '@/apps/HomeComputers/computers';
import { useOpenComputer } from '@/apps/HomeComputers/useOpenComputer';
import { openPath } from '@/apps/openPath';
import { useFsStore } from '@/common/fs';
import type { GuestId } from '@/common/network/machine';
import { useAppsStore } from '@/common/stores/appsStore';
import { tried } from '@/common/tips/triedStore';
import { builtInImage } from '@/common/wallpapers';
import { Button } from '@/components/atoms/Button/Button';
import { CASES } from '@/components/atoms/ComputerCase/cases';
import { ComputerCase } from '@/components/atoms/ComputerCase/ComputerCase';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import type { MailLaunchArgs } from '../main';
import { Attachment, computerOf, formatMailDate, Message } from '../mailStore';

const LINK = /(https?:\/\/[^\s<>]+|www\.[^\s<>]+|[\w.-]+@[\w-]+\.[a-z]{2,})/gi;

/** Le corps d'un message : ses adresses Web et de courrier sont des liens. */
const LinkedText: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(LINK).map((part, index) =>
      index % 2 === 0 ? (
        part
      ) : (
        <button
          key={index}
          type="button"
          className={styles.link}
          onClick={() => (part.includes('@') ? useAppsStore.getState().launchApp('msimn.exe', { to: part } satisfies MailLaunchArgs) : openPath(part))}
        >
          {part}
        </button>
      )
    )}
  </>
);

/** Image d'une pièce jointe, celles du site comme celles de l'utilisateur. */
const pictureOf = ({ content, dataUrl }: Attachment): string | undefined =>
  dataUrl?.startsWith('data:image') ? dataUrl : content.startsWith('builtin:') ? (builtInImage(content.slice('builtin:'.length)) ?? undefined) : undefined;

/** Bandeau des lettres où quelqu'un parle de son ordinateur, tant qu'on peut s'en servir. */
const ComputerBand: React.FC<{ windowId: string; guest: GuestId }> = ({ windowId, guest }) => {
  const { t } = useTranslation('HomeComputers');
  const computer = useComputers().find(({ id }) => id === guest);
  const { open, notice } = useOpenComputer(windowId);
  if (!computer || computer.state === 'gone' || computer.state === 'here') return null;
  return (
    <div className={styles.band}>
      <ComputerCase model={CASES[guest]} isLit={computer.state === 'open'} height={42} />
      <span>{t(`help.${guest}.text`)}</span>
      <Button onClick={() => open(computer)}>{t(`help.${guest}.${computer.state === 'open' ? 'again' : 'go'}`)}</Button>
      {notice}
    </div>
  );
};

interface MessageViewProps {
  windowId: string;
  message: Message;
  /** Fenêtre d'un message : l'en-tête montre aussi la date et les copies. */
  isFull?: boolean;
}

/** En-tête, texte et pièces jointes d'un message. */
export const MessageView: React.FC<MessageViewProps> = ({ windowId, message, isFull = false }) => {
  const { t } = useTranslation('Mail');
  const [saving, setSaving] = useState<Attachment | null>(null);
  const guest = computerOf(message);
  const field = (label: string, value: string) =>
    value && (
      <div>
        <strong>{label}</strong> {value}
      </div>
    );
  return (
    <>
      <div className={styles.header}>
        <div className={styles.fields}>
          {field(t('from'), `${message.fromName} <${message.from}>`)}
          {isFull && field(t('date'), formatMailDate(message.time, 'full'))}
          {field(t('to'), message.to)}
          {field(t('cc'), message.cc)}
          {field(t('subject'), message.subject)}
        </div>
        {message.attachments.length > 0 && (
          <div className={styles.attachments}>
            {message.attachments.map((attachment) => (
              <button key={attachment.name} type="button" title={t('saveAttachment')} onClick={() => setSaving(attachment)}>
                <img src={pickIcon(fileIconSet(attachment.name), 16)} alt="" />
                {attachment.name} ({formatDiskSize(attachment.size)})
              </button>
            ))}
          </div>
        )}
      </div>
      {guest && <ComputerBand windowId={windowId} guest={guest} />}
      <div className={styles.text} tabIndex={0}>
        <LinkedText text={message.body} />
        {message.attachments.map((attachment) => {
          const picture = pictureOf(attachment);
          return (
            picture && (
              <React.Fragment key={attachment.name}>
                <hr />
                <img src={picture} alt={attachment.name} />
              </React.Fragment>
            )
          );
        })}
      </div>
      {saving && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName={saving.name}
          initialDirectory={SPECIAL_PATHS.myDocuments}
          filters={[{ label: t('allFiles') }]}
          onSelect={(path) => {
            useFsStore.getState().writeFile(path, saving.content, saving.dataUrl);
            tried('photo-de-mamie');
            setSaving(null);
          }}
          onClose={() => setSaving(null)}
        />
      )}
    </>
  );
};
