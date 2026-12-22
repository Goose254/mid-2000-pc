import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './Printing.module.scss';

import PrinterIcon from '@/assets/icons/printer.svg';
import { parseRange } from '@/common/printing/page';
import { usePrintJobs } from '@/common/printing/printJobs';
import { useAppsStore } from '@/common/stores/appsStore';
import { usePrintersStore } from '@/common/stores/printersStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

export interface PrintRequest {
  printerId: string;
  /** Feuilles à imprimer, toutes copies comprises. */
  sheets: number;
}

interface PrintDialogProps {
  windowId: string;
  /** Pages du document. */
  count: number;
  /** Page montrée dans l'aperçu. */
  onPrint: (request: PrintRequest) => void;
  onSetup: () => void;
  onClose: () => void;
}

const MAX_COPIES = 999;

/** « Imprimer » : l'imprimante, les pages et le nombre de copies. */
export const PrintDialog: React.FC<PrintDialogProps> = ({ windowId, count, onPrint, onSetup, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'printing' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { printers, defaultId } = usePrintersStore((state) => state.settings);
  const jobs = usePrintJobs((state) => state.jobs);
  const [printerId, setPrinterId] = useState(defaultId ?? printers[0]?.id ?? '');
  const [range, setRange] = useState<'all' | 'current' | 'pages'>('all');
  const [pages, setPages] = useState(count > 1 ? `1-${count}` : '1');
  const [copies, setCopies] = useState('1');
  const [isCollated, setIsCollated] = useState(true);
  const [isInvalid, setIsInvalid] = useState(false);

  const printer = printers.find(({ id }) => id === printerId);
  const waiting = jobs.filter((job) => job.printerId === printerId).length;
  const status = printer && (printer.isPaused ? t('paused') : waiting > 0 ? t('waiting', { count: waiting }) : t('ready'));
  const quantity = Math.max(1, Math.min(MAX_COPIES, Number(copies) || 1));
  const print = () => {
    if (!printer) return;
    const chosen = range === 'pages' ? parseRange(pages, count) : [1];
    if (!chosen) {
      setIsInvalid(true);
      return;
    }
    onPrint({ printerId, sheets: (range === 'all' ? count : chosen.length) * quantity });
  };

  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={print}>
      <div className={styles.sheet}>
        <Tabs>
          <TabList><Tab>{t('general')}</Tab></TabList>
          <TabPanel>
            <DialogPage size={[498, 322]}>
              <PageGroup box={[10, 11, 478, 169]} label={t('select')}>
                <At box={[21, 28, 456, 88]}>
                  <div className={styles.printers} role="listbox" aria-label={t('select')}>
                    <button type="button" role="option" aria-selected={false} onDoubleClick={() => { onClose(); void useAppsStore.getState().launchApp('prnwiz.exe'); }}>
                      <img src={PrinterIcon} alt="" />
                      <span>{t('add')}</span>
                    </button>
                    {printers.map(({ id, name }) => (
                      <button key={id} type="button" role="option" aria-selected={id === printerId} onClick={() => setPrinterId(id)} onDoubleClick={print}>
                        <img src={PrinterIcon} alt="" />
                        <span>{name}</span>
                      </button>
                    ))}
                  </div>
                </At>
                <At box={[21, 124, 80]}>{t('status')}</At>
                <At box={[102, 124, 152]}>{status}</At>
                <At box={[21, 141, 80]}>{t('location')}</At>
                <At box={[102, 141, 218]}>{printer?.port}</At>
                <At box={[21, 159, 80]}>{t('comment')}</At>
                <At box={[102, 159, 218]}>{printer?.model}</At>
                <At box={[261, 125, 140, 16]}><Checkbox label={t('toFile')} checked={false} disabled onChange={() => undefined} /></At>
                <At box={[402, 120, 80, 23]}><Button disabled={!printer} onClick={onSetup}>{t('preferences')}</Button></At>
                <At box={[332, 150, 150, 23]}><Button disabled>{t('find')}</Button></At>
              </PageGroup>
              <PageGroup box={[10, 192, 228, 119]} label={t('range')}>
                <At box={[22, 210, 87, 16]}><Radio name="range" label={t('all')} checked={range === 'all'} onChange={() => setRange('all')} /></At>
                <At box={[22, 231, 74, 16]}><Radio name="range" label={t('selection')} checked={false} disabled onChange={() => undefined} /></At>
                <At box={[98, 231, 110, 16]}><Radio name="range" label={t('current')} checked={range === 'current'} onChange={() => setRange('current')} /></At>
                <At box={[22, 254, 70, 16]}><Radio name="range" label={t('some')} checked={range === 'pages'} onChange={() => setRange('pages')} /></At>
                <At box={[98, 252, 134, 20]}><Input value={pages} aria-label={t('some')} onFocus={() => setRange('pages')} onChange={(event) => setPages(event.target.value)} /></At>
                <At box={[18, 276, 214]}>{t('rangeNote')}</At>
              </PageGroup>
              <PageGroup box={[244, 192, 244, 119]} label={t('copies')}>
                <At box={[252, 213, 120]}>{t('copyCount')}</At>
                <At box={[380, 210, 38, 20]}><Input value={copies} inputMode="numeric" aria-label={t('copyCount')} onChange={(event) => setCopies(event.target.value.replace(/\D/g, '').slice(0, 3))} /></At>
                <At box={[418, 210, 16, 20]}><Spinner label={t('copyCount')} onStep={(step) => setCopies(String(Math.max(1, Math.min(MAX_COPIES, quantity + step))))} /></At>
                <At box={[252, 254, 120, 16]}><Checkbox label={t('collate')} checked={isCollated} disabled={quantity < 2} onChange={(event) => setIsCollated(event.target.checked)} /></At>
                <At box={[384, 246, 96, 40]}><Sheets isCollated={isCollated || quantity < 2} /></At>
              </PageGroup>
            </DialogPage>
          </TabPanel>
        </Tabs>
        <div className={styles.buttons}>
          <Button disabled={!printer} data-autofocus="" onClick={print}>{t('confirm')}</Button>
          <Button onClick={onClose}>{tDialog('cancel')}</Button>
          <Button disabled>{tDialog('apply')}</Button>
        </div>
      </div>
      {isInvalid && <MessageBox windowId={windowId} title={t('title')} icon="warning" message={t('badRange')} confirmLabel={tDialog('ok')} onConfirm={() => setIsInvalid(false)} />}
    </Dialog>
  );
};

/** Dessin des copies : assemblées, ou page par page. */
const Sheets: React.FC<{ isCollated: boolean }> = ({ isCollated }) => (
  <svg width={96} height={36} aria-hidden="true" fontSize={9} textAnchor="middle" shapeRendering="crispEdges">
    {[0, 1].flatMap((pile) =>
      [2, 1, 0].map((depth) => (
        <g key={`${pile}${depth}`} transform={`translate(${pile * 44 + (2 - depth) * -7 + 22} ${(2 - depth) * 5})`}>
          <rect x={0.5} y={0.5} width={18} height={23} fill="#fff" stroke="#000" />
          <text x={13} y={20}>{isCollated ? depth + 1 : pile + 1}</text>
        </g>
      ))
    )}
  </svg>
);
