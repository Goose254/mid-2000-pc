import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { countPages, PrintedDocument } from './PageView';
import { PageSetupDialog } from './PageSetupDialog';
import { PrintDialog } from './PrintDialog';
import { PrintPreview } from './PrintPreview';
import { pageBox, usePageStore } from '@/common/printing/page';
import { submitJob } from '@/common/printing/printJobs';
import { useAppsStore } from '@/common/stores/appsStore';
import { usePrintersStore } from '@/common/stores/printersStore';
import { systemDate } from '@/common/utils/systemClock';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

interface PrintingOptions {
  windowId: string;
  /** Nom du document, dans la file d'attente et l'en-tête. */
  name: string;
  /** Ce qui s'imprime, au moment où on le demande. */
  getHtml: () => string;
  hasHeader?: boolean;
}

export interface Printing {
  print: () => void;
  preview: () => void;
  setup: () => void;
  /** L'aperçu, à montrer à la place du document. */
  view: React.ReactNode;
  dialogs: React.ReactNode;
}

type OpenDialog = 'print' | 'setup' | 'noPrinter' | 'noSpooler';

/** Impression d'un document : « Imprimer », « Mise en page » et « Aperçu avant impression ». */
export const usePrinting = ({ windowId, name, getHtml, hasHeader }: PrintingOptions): Printing => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'printing' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { settings: setup, change } = usePageStore();
  const [document, setDocument] = useState<PrintedDocument | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const box = pageBox(setup);

  const capture = () => {
    const now = systemDate();
    const next: PrintedDocument = {
      name,
      html: getHtml(),
      hasHeader,
      date: now.toLocaleDateString(i18n.language),
      time: now.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }),
    };
    setDocument(next);
    return next;
  };
  /** Sans imprimante, Windows propose d'en installer une. */
  const withPrinter = (action: () => void) => (usePrintersStore.getState().settings.printers.length > 0 ? action() : setDialog('noPrinter'));
  const close = () => setDialog(null);
  const print = () => withPrinter(() => {
    if (!isPreviewing) capture();
    setDialog('print');
  });

  const count = document && (dialog === 'print' || isPreviewing) ? countPages(document.html, box) : 1;
  return {
    print,
    preview: () => withPrinter(() => {
      capture();
      setIsPreviewing(true);
    }),
    setup: () => withPrinter(() => setDialog('setup')),
    view: isPreviewing && document && <PrintPreview document={document} setup={setup} box={box} count={count} onPrint={print} onClose={() => setIsPreviewing(false)} />,
    dialogs: (
      <>
        {dialog === 'print' && document && (
          <PrintDialog
            windowId={windowId}
            count={count}
            onSetup={() => setDialog('setup')}
            onPrint={({ printerId, sheets }) => {
              // Une feuille pèse d'autant plus qu'elle porte d'images.
              const size = Math.round((4096 + document.html.length * 1.5) * Math.max(1, sheets / count));
              setIsPreviewing(false);
              setDialog(submitJob({ printerId, document: name, pages: sheets, size }) ? null : 'noSpooler');
            }}
            onClose={close}
          />
        )}
        {dialog === 'setup' && (
          <PageSetupDialog
            windowId={windowId}
            setup={setup}
            hasHeader={hasHeader}
            onSubmit={change}
            onPrinter={() => void useAppsStore.getState().launchApp('explorer.exe', { location: { kind: 'system', place: 'printers' } })}
            onClose={close}
          />
        )}
        {dialog === 'noPrinter' && (
          <MessageBox
            windowId={windowId}
            title={t('title')}
            icon="warning"
            message={t('noPrinter')}
            confirmLabel={tDialog('yes')}
            onConfirm={() => {
              close();
              void useAppsStore.getState().launchApp('prnwiz.exe');
            }}
            cancelLabel={tDialog('no')}
            onCancel={close}
          />
        )}
        {dialog === 'noSpooler' && <MessageBox windowId={windowId} title={t('title')} icon="error" message={t('noSpooler')} confirmLabel={tDialog('ok')} onConfirm={close} />}
      </>
    ),
  };
};

/** Texte brut, tel quel dans une page. */
export const escapeHtml = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
