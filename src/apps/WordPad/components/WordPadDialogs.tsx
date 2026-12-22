import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wordpad.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import { Bar, DOCUMENT_KINDS, DocumentKind, formatMeasure, KindOptions, parseMeasure, Unit, useWordPadOptions, WordPadOptions } from '../options';
import { Alignment, Indent } from '../richText';

interface DialogProps {
  windowId: string;
  onClose: () => void;
}

const ALIGNMENTS: Alignment[] = ['left', 'center', 'right'];

interface ParagraphDialogProps extends DialogProps {
  indent: Indent;
  align: Alignment;
  onSubmit: (indent: Indent, align: Alignment) => void;
}

/** « Paragraphe » : retraits, dans l'unité choisie, et alignement. */
export const ParagraphDialog: React.FC<ParagraphDialogProps> = ({ windowId, indent, align, onSubmit, onClose }) => {
  const { t, i18n } = useTranslation('WordPad');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const unit = useWordPadOptions((state) => state.settings.unit);
  const show = (points: number) => formatMeasure(points, unit, i18n.language);
  const [texts, setTexts] = useState({ left: show(indent.left), right: show(indent.right), first: show(indent.first) });
  const [alignment, setAlignment] = useState(align);
  const [isWrong, setIsWrong] = useState(false);
  const submit = () => {
    const [left, right, first] = [texts.left, texts.right, texts.first].map((text) => parseMeasure(text, unit));
    if (left === null || right === null || first === null || left < 0 || right < 0 || left + first < 0) {
      setIsWrong(true);
      return false;
    }
    onSubmit({ left, right, first }, alignment);
  };
  return (
    <>
      <PageDialog windowId={windowId} title={t('paragraph.title')} size={[285, 180]} ok={[202, 16]} cancel={[202, 44]} onSubmit={submit} onClose={onClose}>
        <PageGroup box={[10, 11, 183, 122]} label={t('paragraph.indent')}>
          {(['left', 'right', 'first'] as const).map((side, index) => (
            <React.Fragment key={side}>
              <At box={[20, 34 + index * 34, 72, 13]}>{t(`paragraph.${side}`)}</At>
              <At box={[93, 31 + index * 34, 90, 23]}>
                <Input
                  aria-label={t(`paragraph.${side}`)}
                  autoFocus={index === 0}
                  value={texts[side]}
                  onFocus={({ target }) => target.select()}
                  onChange={({ target }) => setTexts({ ...texts, [side]: target.value })}
                />
              </At>
            </React.Fragment>
          ))}
        </PageGroup>
        <At box={[20, 148, 72, 13]}>{t('paragraph.align')}</At>
        <At box={[93, 145, 90]}>
          <Select aria-label={t('paragraph.align')} value={alignment} onChange={({ target }) => setAlignment(target.value as Alignment)}>
            {ALIGNMENTS.map((id) => (
              <option key={id} value={id}>
                {t(`paragraph.${id}Align`)}
              </option>
            ))}
          </Select>
        </At>
      </PageDialog>
      {isWrong && (
        <MessageBox windowId={windowId} title="WordPad" icon="warning" message={t('notMeasure')} confirmLabel={tDialog('ok')} onConfirm={() => setIsWrong(false)} />
      )}
    </>
  );
};

/** « Tabulations » : liste des taquets du paragraphe, à définir ou à effacer. */
export const TabsDialog: React.FC<DialogProps & { tabs: number[]; onSubmit: (tabs: number[]) => void }> = ({ windowId, tabs: initial, onSubmit, onClose }) => {
  const { t, i18n } = useTranslation('WordPad');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const unit = useWordPadOptions((state) => state.settings.unit);
  const [tabs, setTabs] = useState(initial);
  const [text, setText] = useState('');
  const [isWrong, setIsWrong] = useState(false);
  const show = (tab: number) => formatMeasure(tab, unit, i18n.language);
  const typed = parseMeasure(text, unit);
  const withTyped = () => (typed !== null && typed > 0 && !tabs.includes(typed) ? [...tabs, typed].sort((a, b) => a - b) : tabs);
  const define = () => {
    if (typed === null || typed <= 0) setIsWrong(true);
    else {
      setTabs(withTyped());
      setText('');
    }
  };
  return (
    <>
      <PageDialog windowId={windowId} title={t('tabs.title')} size={[279, 193]} ok={[192, 16]} cancel={[192, 44]} onSubmit={() => onSubmit(withTyped())} onClose={onClose}>
        <PageGroup box={[10, 11, 171, 167]} label={t('tabs.position')}>
          <At box={[20, 29, 152, 20]}>
            <Input aria-label={t('tabs.position')} value={text} autoFocus onChange={({ target }) => setText(target.value)} />
          </At>
          <At box={[20, 49, 152, 86]}>
            <ul className={styles.stops} role="listbox" aria-label={t('tabs.title')}>
              {tabs.map((tab) => (
                <li key={tab} role="option" aria-selected={tab === typed} onClick={() => setText(show(tab))}>
                  {show(tab)}
                </li>
              ))}
            </ul>
          </At>
          <At box={[20, 141, 72, 23]}>
            <Button disabled={text.trim() === ''} onClick={define}>
              {t('tabs.define')}
            </Button>
          </At>
          <At box={[99, 141, 72, 23]}>
            <Button
              disabled={typed === null || !tabs.includes(typed)}
              onClick={() => {
                setTabs(tabs.filter((tab) => tab !== typed));
                setText('');
              }}
            >
              {t('tabs.clear')}
            </Button>
          </At>
        </PageGroup>
        <At box={[192, 72, 75, 23]}>
          <Button disabled={tabs.length === 0} onClick={() => setTabs([])}>
            {t('tabs.clearAll')}
          </Button>
        </At>
      </PageDialog>
      {isWrong && (
        <MessageBox windowId={windowId} title="WordPad" icon="warning" message={t('notMeasure')} confirmLabel={tDialog('ok')} onConfirm={() => setIsWrong(false)} />
      )}
    </>
  );
};

interface ListDialogProps extends DialogProps {
  title: string;
  label: string;
  items: string[];
  onSubmit: (index: number) => void;
}

/** Une liste et deux boutons : « Date et heure » et « Nouveau » ont le même dessin. */
export const ListDialog: React.FC<ListDialogProps> = ({ windowId, title, label, items, onSubmit, onClose }) => {
  const [selected, setSelected] = useState(0);
  return (
    <PageDialog windowId={windowId} title={title} size={[278, 182]} ok={[190, 28]} cancel={[190, 55]} onSubmit={() => onSubmit(selected)} onClose={onClose}>
      <At box={[10, 11, 250, 13]}>{label}</At>
      <At box={[10, 28, 170, 141]}>
        <div
          onDoubleClick={() => {
            onSubmit(selected);
            onClose();
          }}
        >
        <Select
          aria-label={label}
          size={10}
          value={selected}
          onChange={({ target }) => setSelected(Number(target.value))}
        >
          {items.map((item, index) => (
            <option key={item} value={index}>
              {item}
            </option>
          ))}
        </Select>
        </div>
      </At>
    </PageDialog>
  );
};

const UNIT_PLACES: [Unit, number, number][] = [
  ['inches', 20, 34],
  ['centimeters', 111, 34],
  ['points', 20, 63],
  ['picas', 111, 63],
];
const WRAPS: [KindOptions['wrap'], number][] = [
  ['none', 34],
  ['window', 63],
  ['ruler', 93],
];
const BARS: [Bar, number][] = [
  ['toolbar', 34],
  ['formatBar', 57],
  ['ruler', 80],
  ['statusBar', 102],
];

/** « Options » : unités, puis un onglet par type de document. */
export const OptionsDialog: React.FC<DialogProps & { kind: DocumentKind }> = ({ windowId, kind, onClose }) => {
  const { t } = useTranslation('WordPad');
  const { settings, change } = useWordPadOptions();
  const [draft, setDraft] = useState<WordPadOptions>(settings);
  const setKind = (id: DocumentKind, options: Partial<KindOptions>) =>
    setDraft({ ...draft, kinds: { ...draft.kinds, [id]: { ...draft.kinds[id], ...options } } });
  return (
    <SheetDialog
      windowId={windowId}
      title={t('options.title')}
      width={446}
      panelHeight={152}
      initialTab={DOCUMENT_KINDS.indexOf(kind) + 1}
      hasChanges={JSON.stringify(draft) !== JSON.stringify(settings)}
      onApply={() => change(draft)}
      onClose={onClose}
      tabs={[
        {
          label: t('options.title'),
          content: (
            <DialogPage size={[420, 140]}>
              <PageGroup box={[10, 11, 396, 86]} label={t('options.units')}>
                {UNIT_PLACES.map(([unit, x, y]) => (
                  <At key={unit} box={[x, y, 90, 16]}>
                    <Radio name="unit" label={t(`options.${unit}`)} checked={draft.unit === unit} onChange={() => setDraft({ ...draft, unit })} />
                  </At>
                ))}
              </PageGroup>
              <At box={[10, 107, 250, 16]}>
                <Checkbox label={t('options.selectsWords')} checked={draft.selectsWords} onChange={({ target }) => setDraft({ ...draft, selectsWords: target.checked })} />
              </At>
            </DialogPage>
          ),
        },
        ...DOCUMENT_KINDS.map((id) => ({
          label: t(`options.${id}`),
          content: (
            <DialogPage size={[420, 140]}>
              <PageGroup box={[10, 11, 192, 117]} label={t('options.wrap')}>
                {WRAPS.map(([wrap, y]) => (
                  <At key={wrap} box={[20, y, 175, 16]}>
                    <Radio name={`wrap-${id}`} label={t(`options.wrap_${wrap}`)} checked={draft.kinds[id].wrap === wrap} onChange={() => setKind(id, { wrap })} />
                  </At>
                ))}
              </PageGroup>
              <PageGroup box={[216, 11, 192, 117]} label={t('options.bars')}>
                {BARS.map(([bar, y]) => (
                  <At key={bar} box={[230, y, 150, 16]}>
                    <Checkbox label={t(`menu.view.${bar}`)} checked={draft.kinds[id][bar]} onChange={({ target }) => setKind(id, { [bar]: target.checked })} />
                  </At>
                ))}
              </PageGroup>
            </DialogPage>
          ),
        })),
      ]}
    />
  );
};
