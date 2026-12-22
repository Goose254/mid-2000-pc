import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useFsStore } from '@/common/fs';
import { useComputerStore } from '@/common/stores/computerStore';
import { systemNow } from '@/common/utils/systemClock';
import { addCounters, CounterChoice, DEFAULT_SETTINGS, defaultCounters, MonitorSettings, parsePath, pathOf, readCounters, track, Tracked } from './monitor';
import { addSample, inOrder, NO_SAMPLES, readLog, SAMPLE_COUNT, Samples, Statistics, statisticsOf } from './samples';

/** Compteurs copiés par Ctrl+C, à coller ici ou après avoir rouvert la fenêtre. */
let copied: Tracked[] | null = null;

/** État du Moniteur système : il continue de relever même quand un autre dossier de la console est affiché. */
export const useMonitor = () => {
  const { t } = useTranslation('Performance');
  const computer = useComputerStore((state) => state.name);
  const [settings, setSettings] = useState<MonitorSettings>(DEFAULT_SETTINGS);
  const [counters, setCounters] = useState(defaultCounters);
  const [selected, setSelected] = useState<string | null>(() => counters[0].key);
  const [samples, setSamples] = useState<Samples>(NO_SAMPLES);
  const [isHighlighted, setIsHighlighted] = useState(false);
  /** Journal affiché à la place de l'activité en cours. */
  const [log, setLog] = useState<string | null>(null);
  const [hasCopy, setHasCopy] = useState(copied !== null);
  const latest = useRef(counters);
  latest.current = counters;

  const nameOf = (id: number) => t(`counter.${id}`);
  const sample = useCallback(() => {
    const values = readCounters(latest.current);
    setSamples((before) => addSample(before, systemNow(), values));
  }, []);

  const isRunning = settings.isSampling && log === null;
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(sample, settings.interval * 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, sample, settings.interval]);

  /** Remplace la liste ; ce qui était choisi le reste s'il y est encore. */
  const change = (next: Tracked[]) => {
    const index = counters.findIndex(({ key }) => key === selected);
    setCounters(next);
    if (!next.some(({ key }) => key === selected)) setSelected(next[Math.min(index, next.length - 1)]?.key ?? next[0]?.key ?? null);
  };

  /** Ajoute des compteurs ; `false` si certains y étaient déjà et n'ont pas été repris. */
  const add = (choices: CounterChoice[]): boolean => {
    const { list, hasSkipped } = addCounters(counters, choices, settings.allowsDuplicates);
    setCounters(list);
    if (list.length > counters.length) setSelected(list[list.length - 1].key);
    return !hasSkipped;
  };

  const clear = () => setSamples(NO_SAMPLES);

  /** Affiche un journal, ou revient à l'activité en cours ; `false` s'il est illisible. */
  const openLog = (path: string | null): boolean => {
    if (path === null) {
      if (log !== null) {
        setLog(null);
        clear();
      }
      return true;
    }
    const disk = useFsStore.getState();
    const content = disk.exists(path) ? readLog(disk.readFile(path)) : null;
    if (!content) return false;
    // Le journal dit quels compteurs il contient.
    const columns = content.paths.flatMap((name, index) => {
      const choice = parsePath(name, nameOf);
      return choice ? [{ choice, index }] : [];
    });
    const next = addCounters([], columns.map(({ choice }) => choice), true).list;
    // Plus long que le graphique : on n'en garde qu'un relevé sur n.
    const every = Math.ceil(content.rows.length / SAMPLE_COUNT);
    setSamples(
      content.rows
        .filter((_, index) => index % every === 0)
        .reduce((all, row) => addSample(all, row.time, Object.fromEntries(next.map(({ key }, index) => [key, row.values[columns[index].index] ?? null]))), NO_SAMPLES)
    );
    setCounters(next);
    setSelected(next[0]?.key ?? null);
    setLog(path);
    return true;
  };

  const statistics = (key: string): Statistics | null => statisticsOf(samples, key);
  /** Valeur du rapport et de l'histogramme : la dernière, ou celle que demandent les réglages. */
  const valueOf = (key: string): number | null => {
    const values = statistics(key);
    if (!values) return null;
    const { reportValue } = settings;
    // Par défaut, un journal montre sa moyenne et l'activité en cours sa dernière valeur.
    if (reportValue === 'default') return log === null ? values.last : values.average;
    return reportValue === 'current' ? values.last : values[reportValue];
  };

  const order = inOrder(samples);
  /** Secondes couvertes par le graphique. */
  const duration = log === null ? SAMPLE_COUNT * settings.interval : ((samples.times[order[order.length - 1]] ?? 0) - (samples.times[order[0]] ?? 0)) / 1000;

  return {
    settings,
    setSettings: (changes: Partial<MonitorSettings>) => setSettings((before) => ({ ...before, ...changes })),
    counters,
    change,
    add,
    selected,
    setSelected,
    samples,
    sample,
    clear,
    isHighlighted,
    setIsHighlighted,
    log,
    openLog,
    statistics,
    valueOf,
    duration,
    computer,
    nameOf,
    labelOf: (choice: CounterChoice) => pathOf(choice, computer, nameOf),
    hasCopy,
    copy: () => {
      copied = counters;
      setHasCopy(true);
    },
    paste: () => {
      if (!copied) return;
      const next = copied.map((entry) => ({ ...track(entry, []), color: entry.color, scale: entry.scale, width: entry.width, style: entry.style }));
      setCounters(next);
      setSelected(next[0]?.key ?? null);
    },
  };
};

export type Monitor = ReturnType<typeof useMonitor>;
