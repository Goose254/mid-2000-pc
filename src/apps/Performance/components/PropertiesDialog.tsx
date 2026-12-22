import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './performance.module.scss';

import { fontStyle } from '@/apps/Notepad/font';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { ColorDialog } from '@/components/organisms/ColorDialog/ColorDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { FontDialog } from '@/components/organisms/FontDialog/FontDialog';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import { addCounters, COLORS, ColorTarget, CounterChoice, Display, LINE_STYLES, LineStyle, MonitorSettings, ReportValue, Tracked } from '../monitor';
import { checkRange, formatScale, isValidInterval, SCALES } from '../samples';
import { AddCounters } from './AddCounters';
import { ListBox } from './ListBox';

export const SOURCE_TAB = 1;
export const DATA_TAB = 2;
const PAGE: [number, number] = [417, 354];

const DISPLAYS: Display[] = ['graph', 'histogram', 'report'];
const COLOR_TARGETS: ColorTarget[] = ['graph', 'control', 'text', 'grid', 'bar'];
/** Valeurs du rapport, à la place que leur donne la boîte d'origine. */
const REPORT_VALUES: [ReportValue, number, number][] = [['default', 26, 151], ['current', 26, 176], ['minimum', 132, 151], ['maximum', 132, 176], ['average', 255, 151]];

/** Teinte à donner à la boîte « Couleurs » : les fonds suivent le thème tant qu'on n'y touche pas. */
const plainColor = (color: string): string => (color.startsWith('var(') ? '#ece9d8' : color);

interface PropertiesDialogProps {
  windowId: string;
  initialTab: number;
  settings: MonitorSettings;
  counters: Tracked[];
  selected: string | null;
  /** Journal affiché, ou `null` pour l'activité en cours. */
  log: string | null;
  labelOf: (choice: CounterChoice) => string;
  /** Lit un journal ; `false` si ce n'en est pas un. */
  onOpenLog: (path: string | null) => boolean;
  onApply: (settings: MonitorSettings, counters: Tracked[]) => void;
  onClose: () => void;
}

/** « Propriétés de Moniteur système ». */
export const PropertiesDialog: React.FC<PropertiesDialogProps> = ({ windowId, initialTab, settings, counters, selected, log, labelOf, onOpenLog, onApply, onClose }) => {
  const { t, i18n } = useTranslation('Performance');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const [draft, setDraft] = useState(settings);
  const [list, setList] = useState(counters);
  const [current, setCurrent] = useState(selected ?? counters[0]?.key ?? null);
  const [interval, setIntervalText] = useState(String(settings.interval));
  const [range, setRange] = useState({ minimum: String(settings.minimum), maximum: String(settings.maximum) });
  const [usesLog, setUsesLog] = useState(log !== null);
  const [logPath, setLogPath] = useState(log);
  const [target, setTarget] = useState<ColorTarget>('graph');
  const [child, setChild] = useState<'add' | 'log' | 'color' | 'font' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const change = (changes: Partial<MonitorSettings>) => {
    setDraft({ ...draft, ...changes });
    setHasChanges(true);
  };
  const changeList = (next: Tracked[]) => {
    setList(next);
    setHasChanges(true);
  };
  const tracked = list.find(({ key }) => key === current);
  const changeTracked = (changes: Partial<Tracked>) => changeList(list.map((other) => (other.key === current ? { ...other, ...changes } : other)));

  const add = (choices: CounterChoice[]) => {
    const { list: next, hasSkipped } = addCounters(list, choices, draft.allowsDuplicates);
    if (hasSkipped) setError(t('message.duplicate'));
    if (next.length === list.length) return;
    changeList(next);
    setCurrent(next[next.length - 1].key);
  };
  const remove = () => {
    const index = list.findIndex(({ key }) => key === current);
    const next = list.filter(({ key }) => key !== current);
    changeList(next);
    setCurrent(next[Math.min(index, next.length - 1)]?.key ?? null);
  };

  const apply = (): boolean => {
    if (draft.isSampling && !isValidInterval(Number(interval))) {
      setError(t('message.interval'));
      return false;
    }
    const problem = checkRange(range.minimum, range.maximum);
    if (problem) {
      setError(t(`message.${problem}`));
      return false;
    }
    const source = usesLog ? logPath : null;
    if (usesLog && !logPath) {
      setError(t('message.noLog'));
      return false;
    }
    onApply({ ...draft, interval: isValidInterval(Number(interval)) ? Number(interval) : draft.interval, minimum: Number(range.minimum), maximum: Number(range.maximum) }, list);
    if (source !== log && !onOpenLog(source)) {
      setError(t('message.badLog', { name: source }));
      return false;
    }
    setHasChanges(false);
    return true;
  };

  const box = (key: 'showsLegend' | 'showsValueBar' | 'showsToolbar' | 'gridV' | 'gridH' | 'showsNumbers' | 'allowsDuplicates' | 'isSampling', label: string, disabled = false) => (
    <Checkbox label={t(`properties.${label}`)} disabled={disabled} checked={draft[key]} onChange={({ target: { checked } }) => change({ [key]: checked })} />
  );
  const label = (key: string) => t(`properties.${key}`);

  const generalPage = (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 11, 396, 52]} label={label('view')}>
        {DISPLAYS.map((display, index) => (
          <At key={display} box={[[26, 132, 255][index], 31, 118, 16]}>
            <Radio name="display" label={label(`${display}View`)} checked={draft.display === display} onChange={() => change({ display })} />
          </At>
        ))}
      </PageGroup>
      <PageGroup box={[10, 72, 396, 52]} label={label('elements')}>
        <At box={[26, 91, 93, 16]}>{box('showsLegend', 'legend')}</At>
        <At box={[132, 91, 117, 16]}>{box('showsValueBar', 'valueBar')}</At>
        <At box={[255, 91, 114, 16]}>{box('showsToolbar', 'toolbar')}</At>
      </PageGroup>
      <PageGroup box={[10, 132, 396, 75]} label={label('reportData')}>
        {REPORT_VALUES.map(([value, x, y]) => (
          <At key={value} box={[x, y, 105, 16]}>
            <Radio name="report" label={label(value)} checked={draft.reportValue === value} onChange={() => change({ reportValue: value })} />
          </At>
        ))}
      </PageGroup>
      <At box={[10, 216, 118]}>{label('look')}</At>
      <At box={[10, 232, 120]}>
        <Select aria-label={label('look')} value={draft.is3d ? '3d' : 'flat'} onChange={({ target: { value } }) => change({ is3d: value === '3d' })}>
          <option value="flat">{label('flat')}</option>
          <option value="3d">{label('3d')}</option>
        </Select>
      </At>
      <At box={[150, 216, 118]}>{label('border')}</At>
      <At box={[150, 232, 120]}>
        <Select aria-label={label('border')} value={draft.hasBorder ? 'single' : 'none'} onChange={({ target: { value } }) => change({ hasBorder: value === 'single' })}>
          <option value="none">{label('none')}</option>
          <option value="single">{label('single')}</option>
        </Select>
      </At>
      <At box={[10, 270, 235, 16]}>{box('isSampling', 'auto', usesLog)}</At>
      <At box={[246, 266, 76, 21]}>
        <Input
          aria-label={label('auto')}
          disabled={!draft.isSampling || usesLog}
          value={interval}
          onChange={({ target: { value } }) => {
            setIntervalText(value.replace(',', '.'));
            setHasChanges(true);
          }}
        />
      </At>
      <At box={[330, 270, 60]}>{label('seconds')}</At>
      <At box={[10, 296, 369, 16]}>{box('allowsDuplicates', 'duplicates')}</At>
    </DialogPage>
  );

  const chooseSource = (isLog: boolean) => {
    setUsesLog(isLog);
    setHasChanges(true);
  };
  const sourcePage = (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 3, 390, 224]} label={label('sourceGroup')}>
        <At box={[26, 18, 172, 16]}><Radio name="source" label={label('currentActivity')} checked={!usesLog} onChange={() => chooseSource(false)} /></At>
        <At box={[26, 36, 172, 16]}><Radio name="source" label={label('logFiles')} checked={usesLog} onChange={() => chooseSource(true)} /></At>
        <At box={[44, 57, 346, 60]}>
          <ListBox label={label('logFiles')} disabled={!usesLog} items={logPath ? [{ id: logPath, label: logPath }] : []} selected={logPath && usesLog ? [logPath] : []} onSelect={() => undefined} />
        </At>
        <At box={[44, 122, 75, 23]}><Button disabled={!usesLog} onClick={() => setChild('log')}>{label('add')}</Button></At>
        <At box={[124, 122, 75, 23]}><Button disabled={!usesLog || !logPath} onClick={() => setLogPath(null)}>{label('remove')}</Button></At>
        <At box={[26, 150, 160, 16]}><Radio name="source" label={label('database')} disabled checked={false} readOnly /></At>
        <At box={[44, 172, 100]} className={styles.off}>{label('dsn')}</At>
        <At box={[147, 167, 244]}><Select aria-label={label('dsn')} disabled /></At>
        <At box={[44, 202, 100]} className={styles.off}>{label('logSet')}</At>
        <At box={[147, 198, 244]}><Select aria-label={label('logSet')} disabled /></At>
      </PageGroup>
      <At box={[10, 232, 90, 23]}><Button disabled>{label('period')}</Button></At>
    </DialogPage>
  );

  const dataPage = (
    <DialogPage size={PAGE}>
      <At box={[10, 11, 369]}>{label('counters')}</At>
      <At box={[10, 28, 396, 213]}>
        <ListBox label={label('counters')} items={list.map((entry) => ({ id: entry.key, label: labelOf(entry) }))} selected={current ? [current] : []} onSelect={([key]) => setCurrent(key)} />
      </At>
      <At box={[10, 250, 75, 23]}><Button disabled={usesLog} onClick={() => setChild('add')}>{label('add')}</Button></At>
      <At box={[92, 250, 75, 23]}><Button disabled={!tracked} onClick={remove}>{label('remove')}</Button></At>
      <At box={[10, 293, 56]}>{label('color')}</At>
      <At box={[69, 289, 108]}>
        <Select aria-label={label('color')} disabled={!tracked} value={tracked?.color} onChange={({ target: { value } }) => changeTracked({ color: value })}>
          {[...new Set([...COLORS, ...(tracked ? [tracked.color] : [])])].map((color) => <option key={color} value={color} data-swatch={color}>{' '}</option>)}
        </Select>
      </At>
      <At box={[10, 327, 56]}>{label('scale')}</At>
      <At box={[69, 323, 108]}>
        <Select
          aria-label={label('scale')}
          disabled={!tracked}
          value={tracked?.scale === null || !tracked ? 'default' : String(tracked.scale)}
          onChange={({ target: { value } }) => changeTracked({ scale: value === 'default' ? null : Number(value) })}
        >
          <option value="default">{label('defaultScale')}</option>
          {SCALES.map((scale) => <option key={scale} value={String(scale)}>{formatScale(scale, i18n.language)}</option>)}
        </Select>
      </At>
      <At box={[213, 293, 56]}>{label('width')}</At>
      <At box={[272, 289, 108]}>
        <Select aria-label={label('width')} disabled={!tracked} value={String(tracked?.width ?? 1)} onChange={({ target: { value } }) => changeTracked({ width: Number(value) })}>
          {Array.from({ length: 8 }, (_, index) => <option key={index} value={String(index + 1)}>{index + 1}</option>)}
        </Select>
      </At>
      <At box={[213, 327, 56]}>{label('style')}</At>
      <At box={[272, 323, 108]}>
        {/* Windows ne sait tracer en pointillés qu'un trait d'un pixel. */}
        <Select aria-label={label('style')} disabled={!tracked || tracked.width > 1} value={tracked?.style ?? 'solid'} onChange={({ target: { value } }) => changeTracked({ style: value as LineStyle })}>
          {LINE_STYLES.map((style) => <option key={style} value={style}>{t(`lineStyle.${style}`)}</option>)}
        </Select>
      </At>
    </DialogPage>
  );

  const bound = (key: 'minimum' | 'maximum', text: string) => (
    <Input
      aria-label={text}
      value={range[key]}
      onChange={({ target: { value } }) => {
        setRange({ ...range, [key]: value });
        setHasChanges(true);
      }}
    />
  );
  const graphPage = (
    <DialogPage size={PAGE}>
      <At box={[10, 15, 80]}>{label('graphTitle')}</At>
      <At box={[93, 11, 282, 21]}><Input aria-label={label('graphTitle')} value={draft.title} onChange={({ target: { value } }) => change({ title: value })} /></At>
      <At box={[10, 45, 80]}>{label('axis')}</At>
      <At box={[93, 41, 282, 21]}><Input aria-label={label('axis')} value={draft.axis} onChange={({ target: { value } }) => change({ axis: value })} /></At>
      <At box={[10, 80, 369]}>{label('show')}</At>
      <At box={[10, 104, 369, 16]}>{box('gridV', 'gridV')}</At>
      <At box={[10, 128, 369, 16]}>{box('gridH', 'gridH')}</At>
      <At box={[10, 153, 369, 16]}>{box('showsNumbers', 'numbers')}</At>
      <PageGroup box={[10, 185, 396, 88]} label={label('range')}>
        <At box={[26, 209, 64]}>{label('rangeMaximum')}</At>
        <At box={[93, 205, 98, 21]}>{bound('maximum', label('rangeMaximum'))}</At>
        <At box={[26, 238, 64]}>{label('rangeMinimum')}</At>
        <At box={[93, 234, 98, 21]}>{bound('minimum', label('rangeMinimum'))}</At>
      </PageGroup>
    </DialogPage>
  );

  const appearancePage = (
    <DialogPage size={PAGE}>
      <PageGroup box={[10, 8, 396, 96]} label={label('colorGroup')}>
        <At box={[30, 34, 234]}>
          <Select aria-label={label('colorGroup')} value={target} onChange={({ target: { value } }) => setTarget(value as ColorTarget)}>
            {COLOR_TARGETS.map((key) => <option key={key} value={key}>{t(`colors.${key}`)}</option>)}
          </Select>
        </At>
        <At box={[30, 65, 75, 23]}><Button onClick={() => setChild('color')}>{label('change')}</Button></At>
        <At box={[129, 65, 135, 23]}><i className={styles.colorSample} style={{ background: draft.colors[target] }} /></At>
      </PageGroup>
      <PageGroup box={[10, 107, 396, 94]} label={label('fontGroup')}>
        <At box={[30, 135, 76, 23]}><Button onClick={() => setChild('font')}>{label('change')}</Button></At>
        <At box={[129, 135, 260, 47]} className={styles.fontSample}><span style={draft.font ? fontStyle(draft.font) : undefined}>{label('sample')}</span></At>
      </PageGroup>
    </DialogPage>
  );

  return (
    <>
      <SheetDialog
        windowId={windowId}
        title={label('title')}
        width={435}
        panelHeight={358}
        initialTab={initialTab}
        tabs={[
          { label: label('general'), content: generalPage },
          { label: label('source'), content: sourcePage },
          { label: label('data'), content: dataPage },
          { label: label('graph'), content: graphPage },
          { label: label('appearance'), content: appearancePage },
        ]}
        hasChanges={hasChanges}
        onApply={apply}
        onClose={onClose}
      />
      {child === 'add' && <AddCounters windowId={windowId} onAdd={add} onClose={() => setChild(null)} />}
      {child === 'log' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          filters={[{ label: t('file.logs'), extensions: ['csv', 'tsv'] }]}
          onSelect={(path) => {
            setLogPath(path);
            setHasChanges(true);
            setChild(null);
          }}
          onClose={() => setChild(null)}
        />
      )}
      {child === 'color' && (
        <ColorDialog
          windowId={windowId}
          color={plainColor(draft.colors[target])}
          onSelect={(color) => {
            change({ colors: { ...draft.colors, [target]: color } });
            setChild(null);
          }}
          onClose={() => setChild(null)}
        />
      )}
      {child === 'font' && (
        <FontDialog
          windowId={windowId}
          font={draft.font ?? { family: 'Tahoma', size: 8, bold: false, italic: false }}
          onSubmit={(font) => {
            change({ font });
            setChild(null);
          }}
          onClose={() => setChild(null)}
        />
      )}
      {error && <MessageBox windowId={windowId} title={t('message.title')} icon="warning" message={error} confirmLabel={tDialog('ok')} onConfirm={() => setError(null)} />}
    </>
  );
};
