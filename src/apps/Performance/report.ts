import type { TFunction } from 'i18next';

import type { Monitor } from './useMonitor';
import { formatValue, toLog } from './samples';

/** Compteurs rangés par objet, dans l'ordre où ils ont été ajoutés. */
export const byObject = (counters: Monitor['counters']) => {
  const groups = new Map<number, { instances: string[]; counterIds: number[] }>();
  for (const { objectId, counterId, instance } of counters) {
    const group = groups.get(objectId) ?? { instances: [], counterIds: [] };
    if (!group.instances.includes(instance)) group.instances.push(instance);
    if (!group.counterIds.includes(counterId)) group.counterIds.push(counterId);
    groups.set(objectId, group);
  }
  return [...groups.entries()].map(([objectId, group]) => ({ objectId, ...group }));
};

/** « Enregistrer sous » en .tsv : le rapport, comme l'écrit le Moniteur système. */
export const toReport = (monitor: Monitor, t: TFunction<'Performance'>, language: string, now: Date): string => {
  const { counters, computer, nameOf, valueOf, settings, log } = monitor;
  const lines = [
    t('file.reported', { computer: `\\\\${computer}` }),
    t('file.date', { value: now.toLocaleDateString(language) }),
    t('file.time', { value: now.toLocaleTimeString(language) }),
    t('file.data', { value: log ?? t('properties.currentActivity') }),
    t('file.interval', { value: formatValue(settings.interval, language) }),
    '',
    t('file.computer', { value: `\\\\${computer}` }),
  ];
  for (const { objectId, instances, counterIds } of byObject(counters)) {
    lines.push('', t('file.object', { value: nameOf(objectId) }));
    if (instances.some(Boolean)) lines.push(['', ...instances].join('\t'));
    for (const counterId of counterIds) {
      const cells = instances.map((instance) => {
        const tracked = counters.find((other) => other.objectId === objectId && other.counterId === counterId && other.instance === instance);
        const value = tracked ? valueOf(tracked.key) : null;
        return value === null ? '' : formatValue(value, language);
      });
      lines.push([nameOf(counterId), ...cells].join('\t'));
    }
  }
  return lines.join('\r\n') + '\r\n';
};

const escape = (text: string): string => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** `#rrggbb` à la façon de Windows : bleu, vert, rouge. */
const toColorRef = (color: string): number => parseInt(color.replace(/^#(..)(..)(..)$/, '$3$2$1'), 16);

/** « Enregistrer sous » en .htm : l'objet du Moniteur système et ses paramètres. */
export const toWebPage = ({ counters, settings, labelOf }: Monitor, title: string): string => {
  const parameters: [string, string | number][] = [
    ['DisplayType', { graph: 1, histogram: 2, report: 3 }[settings.display]],
    ['ShowLegend', settings.showsLegend ? 1 : 0],
    ['ShowValueBar', settings.showsValueBar ? 1 : 0],
    ['ShowToolbar', settings.showsToolbar ? 1 : 0],
    ['GraphTitle', settings.title],
    ['YAxisLabel', settings.axis],
    ['MinimumScale', settings.minimum],
    ['MaximumScale', settings.maximum],
    ['UpdateInterval', settings.interval],
    ['CounterCount', counters.length],
    ...counters.flatMap((tracked, index): [string, string | number][] => {
      const name = `Counter${String(index + 1).padStart(5, '0')}`;
      return [[`${name}.Path`, labelOf(tracked).replace(/^\\\\[^\\]+/, '')], [`${name}.Color`, toColorRef(tracked.color)], [`${name}.Width`, tracked.width], [`${name}.ScaleFactor`, tracked.scale ?? 0]];
    }),
  ];
  return [
    '<HTML>',
    '<HEAD>',
    `<META NAME="GENERATOR" Content="${escape(title)}">`,
    '</HEAD><BODY>',
    '<OBJECT ID="DISystemMonitor1" WIDTH="100%" HEIGHT="100%"',
    'CLASSID="CLSID:C4D2D8E0-D1DD-11CE-940F-008029004347">',
    ...parameters.map(([name, value]) => `\t<PARAM NAME="${name}" VALUE="${escape(String(value))}">`),
    '</OBJECT>',
    '</BODY>',
    '</HTML>',
    '',
  ].join('\r\n');
};

export const toDataLog = ({ samples, counters, labelOf }: Monitor, isTabbed: boolean): string =>
  toLog(samples, counters.map((tracked) => ({ key: tracked.key, path: labelOf(tracked) })), isTabbed ? '\t' : ',');
