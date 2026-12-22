import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Printing.module.scss';

import { isValidSetup, pageBox, PageSetup, Paper, PAPERS } from '@/common/printing/page';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

interface PageSetupDialogProps {
  windowId: string;
  setup: PageSetup;
  /** Champs « En-tête » et « Pied de page » du Bloc-notes, dont la boîte est disposée autrement. */
  hasHeader?: boolean;
  onSubmit: (setup: PageSetup) => void;
  onPrinter: () => void;
  onClose: () => void;
}

type Margin = 'left' | 'right' | 'top' | 'bottom';

/** « Mise en page » : papier, orientation, marges, et leur aperçu. */
export const PageSetupDialog: React.FC<PageSetupDialogProps> = ({ windowId, setup, hasHeader = false, onSubmit, onPrinter, onClose }) => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'printing' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [draft, setDraft] = useState(setup);
  const [margins, setMargins] = useState(() => {
    const write = (value: number) => value.toLocaleString(i18n.language, { useGrouping: false });
    return { left: write(setup.left), right: write(setup.right), top: write(setup.top), bottom: write(setup.bottom) };
  });
  const [isInvalid, setIsInvalid] = useState(false);

  const read = (name: Margin) => (margins[name].trim() === '' ? NaN : Number(margins[name].replace(',', '.')));
  const next: PageSetup = { ...draft, left: read('left'), right: read('right'), top: read('top'), bottom: read('bottom') };
  const submit = () => {
    if (!isValidSetup(next)) {
      setIsInvalid(true);
      return;
    }
    onSubmit(next);
    onClose();
  };

  // Les deux boîtes de Windows ont les mêmes groupes, ailleurs.
  const [paperTop, groupsTop] = hasHeader ? [13, 112] : [156, 254];
  const margin = (name: Margin, x: number, y: number) => (
    <>
      <At box={[x, y + 4, 54]}>{t(name)}</At>
      <At box={[x + 51, y, 42, 20]}>
        <Input value={margins[name]} inputMode="decimal" aria-label={t(name)} onChange={(event) => setMargins({ ...margins, [name]: event.target.value })} />
      </At>
    </>
  );
  const sample = isValidSetup(next) ? next : setup;
  return (
    <Dialog hasHelp windowId={windowId} title={t('setup')} onClose={onClose} onEnter={submit}>
      <div data-page="" className={styles.setup}>
        <DialogPage size={hasHeader ? [532, 306] : [360, 390]}>
          <PageGroup box={[12, paperTop, 336, 91]} label={t('paper')}>
            <At box={[24, paperTop + 26, 54]}>{t('size')}</At>
            <At box={[96, paperTop + 23, 240, 21]}>
              <Select value={draft.paper} aria-label={t('size')} onChange={(event) => setDraft({ ...draft, paper: event.target.value as Paper })}>
                {(Object.keys(PAPERS) as Paper[]).map((paper) => <option key={paper} value={paper}>{t(`papers.${paper}`)}</option>)}
              </Select>
            </At>
            <At box={[24, paperTop + 58, 54]}>{t('source')}</At>
            <At box={[96, paperTop + 55, 240, 21]}>
              <Select value="auto" aria-label={t('source')} onChange={() => undefined}><option value="auto">{t('auto')}</option></Select>
            </At>
          </PageGroup>
          <PageGroup box={[12, groupsTop, 96, 91]} label={t('orientation')}>
            {([false, true] as const).map((isLandscape, index) => (
              <At key={index} box={[24, groupsTop + 22 + index * 33, 78, 16]}>
                <Radio name="orientation" label={t(isLandscape ? 'landscape' : 'portrait')} checked={draft.isLandscape === isLandscape} onChange={() => setDraft({ ...draft, isLandscape })} />
              </At>
            ))}
          </PageGroup>
          <PageGroup box={[120, groupsTop, 228, 91]} label={t('margins')}>
            {margin('left', 129, groupsTop + 22)}
            {margin('right', 243, groupsTop + 22)}
            {margin('top', 129, groupsTop + 55)}
            {margin('bottom', 243, groupsTop + 55)}
          </PageGroup>
          {hasHeader && (
            <>
              {(['header', 'footer'] as const).map((name, index) => (
                <React.Fragment key={name}>
                  <At box={[9, 221 + index * 31, 80]}>{t(name)}</At>
                  <At box={[90, 218 + index * 31, 258, 20]}>
                    <Input value={draft[name]} aria-label={t(name)} onChange={(event) => setDraft({ ...draft, [name]: event.target.value })} />
                  </At>
                </React.Fragment>
              ))}
              <PageGroup box={[360, 13, 162, 257]} label={t('sample')}>
                <At box={[366, 40, 150, 210]}><Sample setup={sample} /></At>
              </PageGroup>
            </>
          )}
          {!hasHeader && <At box={[90, 8, 180, 142]}><Sample setup={sample} /></At>}
          <At box={hasHeader ? [280, 278, 75, 23] : [120, 358, 72, 23]}><Button onClick={submit}>{tDialog('ok')}</Button></At>
          <At box={hasHeader ? [364, 278, 75, 23] : [198, 358, 72, 23]}><Button onClick={onClose}>{tDialog('cancel')}</Button></At>
          <At box={hasHeader ? [447, 278, 75, 23] : [276, 358, 75, 23]}><Button onClick={onPrinter}>{t('printer')}</Button></At>
        </DialogPage>
      </div>
      {isInvalid && <MessageBox windowId={windowId} title={t('setup')} icon="warning" message={t('badMargins')} confirmLabel={tDialog('ok')} onConfirm={() => setIsInvalid(false)} />}
    </Dialog>
  );
};

/** Feuille miniature, avec ses marges en pointillé et des lignes de texte. */
const Sample: React.FC<{ setup: PageSetup }> = ({ setup }) => {
  const box = pageBox(setup);
  const scale = 128 / Math.max(box.width, box.height);
  const at = (value: number) => Math.round(value * scale);
  return (
    <div className={styles.sample}>
      <div style={{ width: at(box.width), height: at(box.height) }}>
        <div style={{ left: at(box.x), top: at(box.y), width: at(box.innerWidth), height: at(box.innerHeight) }} />
      </div>
    </div>
  );
};
