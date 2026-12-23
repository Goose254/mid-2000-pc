import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getBaseName, getParentPath } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useResumeArgs } from '@/common/utils/useResumeArgs';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog, FileFilter } from './FileDialog';

/** « Fichier récent » : les quatre derniers documents de chaque programme. */
const useRecentFiles = createSettingsStore<Record<string, string[]>>('mid-2000-pc-recent-files-v1', {});
const NO_FILES: string[] = [];
const MAX_RECENT = 4;

/** Arguments de lancement d'une application qui ouvre un fichier. */
export interface DocumentLaunchArgs {
  /** Chemin du fichier à ouvrir ; sans argument, le document est vierge. */
  path: string;
  /** Texte ou image pas encore enregistrés, d'une session reprise ; `path` est vide si le document n'a pas de fichier. */
  draft?: string;
}

interface FileDocumentOptions {
  windowId: string;
  /** Nom de l'application, titre de la fenêtre et des messages. */
  program: string;
  /** Nom d'un document jamais enregistré, sans extension. */
  untitled: string;
  /** Extension proposée à l'enregistrement, sans le point. */
  extension: string;
  filters: FileFilter[];
  /** Filtre choisi d'abord par « Ouvrir » ; le premier par défaut. */
  openFilter?: number;
  /** Ligne « Codage » dans « Ouvrir » et « Enregistrer sous ». */
  hasEncoding?: boolean;
  /** Fichier affiché au départ, déjà lu par l'application. */
  initialPath: string | null;
  initialDirectory?: string;
  isModified: boolean;
  /** Question posée avant de perdre des modifications. */
  unsavedMessage: (name: string) => string;
  /** Lit et montre un fichier, ou un document vierge (`null`) ; lève en cas d'échec. */
  load: (path: string | null) => void | Promise<void>;
  /** Écrit le document ; lève en cas d'échec. */
  write: (path: string) => void;
  /** Ce qui n'est pas encore enregistré, pour le retrouver sur un autre écran. */
  getDraft?: () => string;
}

/** Boîte ouverte ; `then` est la suite d'une action en attente d'enregistrement. */
type OpenDialog =
  | { kind: 'open' }
  | { kind: 'saveAs'; then?: AfterSave }
  | { kind: 'unsaved'; then: () => void };

type AfterSave = (path: string) => void;

export interface FileDocument {
  path: string | null;
  name: string;
  newDocument: () => void;
  openDocument: () => void;
  save: (then?: AfterSave) => void;
  saveAs: () => void;
  /** Derniers fichiers ouverts ou enregistrés par ce programme. */
  recent: string[];
  openRecent: (path: string) => void;
  showMessage: (text: string, icon?: 'error' | 'info') => void;
  /** Boîtes de dialogue, à rendre dans la fenêtre. */
  dialogs: React.ReactNode;
}

/**
 * Document d'une application, sur le disque virtuel : nouveau, ouvrir,
 * enregistrer, et la question de Windows avant de perdre des modifications
 * (autre document, fenêtre fermée, session ou onglet du navigateur quittés).
 */
export const useFileDocument = ({
  windowId,
  program,
  untitled,
  extension,
  filters,
  openFilter,
  hasEncoding,
  initialPath,
  initialDirectory,
  isModified,
  unsavedMessage,
  load,
  write,
  getDraft,
}: FileDocumentOptions): FileDocument => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const [path, setPath] = useState(initialPath);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<{ text: string; icon: 'error' | 'info' } | null>(null);
  const recent = useRecentFiles((state) => state.settings[program] ?? NO_FILES);
  const name = path === null ? untitled : getBaseName(path);

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: `${name} - ${program}` });
  }, [windowId, name, program]);

  useEffect(() => {
    const beforeClose = (proceed: () => void) => {
      if (!isModified) return true;
      setDialog({ kind: 'unsaved', then: proceed });
      return false;
    };
    useWindowsStore.getState().updateWindow(windowId, { beforeClose });
  }, [windowId, isModified]);

  useEffect(() => {
    if (!isModified) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isModified]);

  useEffect(() => {
    if (path === null) return;
    const { settings, change } = useRecentFiles.getState();
    const files = settings[program] ?? NO_FILES;
    if (files[0] !== path) change({ [program]: [path, ...files.filter((file) => file !== path)].slice(0, MAX_RECENT) });
  }, [path, program]);

  useResumeArgs(windowId, () => {
    const draft = isModified ? getDraft?.() : undefined;
    return path === null && draft === undefined ? undefined : ({ path: path ?? '', draft } satisfies DocumentLaunchArgs);
  });

  const closeDialog = () => setDialog(null);
  const showMessage = (text: string, icon: 'error' | 'info' = 'info') => setMessage({ text, icon });
  const showError = (target: string, error: unknown) => showMessage(`${target}\n${fsErrorMessage(error)}`, 'error');

  /** Exécute `action`, après avoir proposé d'enregistrer le document modifié. */
  const afterSaving = (action: () => void) => {
    if (isModified) setDialog({ kind: 'unsaved', then: action });
    else action();
  };

  const show = async (target: string | null) => {
    try {
      await load(target);
      setPath(target);
    } catch (error) {
      showError(target ?? untitled, error);
    }
  };

  const saveTo = (target: string, then?: AfterSave) => {
    try {
      write(target);
    } catch (error) {
      showError(target, error);
      return;
    }
    setPath(target);
    then?.(target);
  };

  const save = (then?: AfterSave) => {
    if (path === null) setDialog({ kind: 'saveAs', then });
    else saveTo(path, then);
  };

  const dialogs = (
    <>
      {(dialog?.kind === 'open' || dialog?.kind === 'saveAs') && (
        <FileDialog
          windowId={windowId}
          mode={dialog.kind === 'open' ? 'open' : 'save'}
          initialName={dialog.kind === 'open' ? '' : path === null ? `${name}.${extension}` : name}
          initialDirectory={(path && getParentPath(path)) ?? initialDirectory}
          filters={filters}
          hasEncoding={hasEncoding}
          initialFilter={dialog.kind === 'open' ? openFilter : undefined}
          onSelect={(target) => {
            closeDialog();
            if (dialog.kind === 'saveAs') saveTo(target, dialog.then);
            else void show(target);
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'unsaved' && (
        <MessageBox
          windowId={windowId}
          title={program}
          icon="warning"
          message={unsavedMessage(name)}
          confirmLabel={t('yes')}
          onConfirm={() => {
            closeDialog();
            save(dialog.then);
          }}
          denyLabel={t('no')}
          onDeny={() => {
            closeDialog();
            dialog.then();
          }}
          cancelLabel={t('cancel')}
          onCancel={closeDialog}
        />
      )}
      {message && (
        <MessageBox
          windowId={windowId}
          title={program}
          icon={message.icon}
          message={message.text}
          confirmLabel={t('ok')}
          onConfirm={() => setMessage(null)}
        />
      )}
    </>
  );

  return {
    path,
    name,
    newDocument: () => afterSaving(() => void show(null)),
    openDocument: () => afterSaving(() => setDialog({ kind: 'open' })),
    save,
    saveAs: () => setDialog({ kind: 'saveAs' }),
    recent,
    openRecent: (target) => afterSaving(() => void show(target)),
    showMessage,
    dialogs,
  };
};
