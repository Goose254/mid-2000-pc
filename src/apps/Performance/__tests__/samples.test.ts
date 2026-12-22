import { describe, expect, it } from 'vitest';

import { computeSystemMetrics } from '@/apps/TaskManager/utils/processMetrics';
import { findCounter, Machine, PERF_OBJECTS, processInstances, TOTAL } from '../counters';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';
import { addCounters, parsePath, pathOf } from '../monitor';
import { addSample, checkRange, formatDuration, formatScale, inOrder, isValidInterval, NO_SAMPLES, readLog, SAMPLE_COUNT, statisticsOf, toLog } from '../samples';

const machineAt = (tick: number): Machine => ({ metrics: computeSystemMetrics([], tick), before: computeSystemMetrics([], tick - 1), tick, network: 10, uptime: 60 });
const fill = (values: (number | null)[]) => values.reduce((samples, value, index) => addSample(samples, index * 1000, { a: value }), NO_SAMPLES);

describe('relevés', () => {
  it('résume ce que montre le graphique', () => {
    expect(statisticsOf(NO_SAMPLES, 'a')).toBeNull();
    expect(statisticsOf(fill([4, null, 10, 1]), 'a')).toEqual({ last: 1, average: 5, minimum: 1, maximum: 10 });
  });

  it('revient à gauche en oubliant les plus anciens', () => {
    const samples = fill(Array.from({ length: SAMPLE_COUNT + 2 }, (_, index) => index));
    expect(samples.position).toBe(1);
    expect(statisticsOf(samples, 'a')).toMatchObject({ last: 101, minimum: 2, maximum: 101 });
    expect(inOrder(samples).slice(0, 2)).toEqual([2, 3]);
  });

  it('un compteur ajouté en route n\'a pas de passé, un compteur retiré s\'oublie', () => {
    const samples = addSample(fill([1, 2]), 2000, { b: 7 });
    expect(samples.values.a).toBeUndefined();
    expect(statisticsOf(samples, 'b')).toEqual({ last: 7, average: 7, minimum: 7, maximum: 7 });
  });

  it('écrit durées et échelles', () => {
    expect(formatDuration(100)).toBe('1:40');
    expect(formatDuration(10_000)).toBe('2:46:40');
    expect(formatScale(2, 'fr')).toBe('100,000');
    expect(formatScale(-6, 'en')).toBe('0.0000010');
  });

  it('refuse les réglages impossibles', () => {
    expect([0.5, 1, 45 * 86_400, 45 * 86_400 + 1].map(isValidInterval)).toEqual([false, true, true, false]);
    expect([checkRange('-1', '5'), checkRange('0', 'x'), checkRange('5', '5'), checkRange('0', '100')]).toEqual(['minimum', 'maximum', 'order', null]);
  });

  it('relit le journal qu\'il a écrit', () => {
    const path = '\\\\PC\\Mémoire\\Pages/s';
    for (const separator of [',', '\t'] as const) {
      const log = readLog(toLog(fill([1.5, null, 3]), [{ key: 'a', path }], separator));
      expect(log?.paths).toEqual([path]);
      expect(log?.rows.map(({ values }) => values[0])).toEqual([1.5, null, 3]);
      expect(log && log.rows[2].time - log.rows[0].time).toBe(2000);
    }
    expect(readLog('bonjour')).toBeNull();
    expect(readLog(toLog(fill([1]), [{ key: 'a', path }], ','))).toBeNull();
  });
});

describe('compteurs', () => {
  it('ont tous un nom et une valeur finie', () => {
    const machine = machineAt(50);
    for (const { id, instances, counters } of PERF_OBJECTS) {
      for (const texts of [fr, en]) expect(texts.counter).toHaveProperty(String(id));
      for (const counter of counters) {
        expect(fr.counter).toHaveProperty(String(counter.id));
        for (const instance of instances?.(machine) ?? ['']) expect(Number.isFinite(counter.read(machine, instance)), `${id}/${counter.id} ${instance}`).toBe(true);
      }
    }
  });

  it('s\'accordent avec le Gestionnaire des tâches', () => {
    const machine = machineAt(12);
    expect(findCounter(238, 6)?.read(machine, TOTAL)).toBe(machine.metrics.cpuUsage);
    expect(findCounter(230, 6)?.read(machine, TOTAL)).toBe(100);
    expect(findCounter(260, 248)?.read(machine, '')).toBe(machine.metrics.processCount);
  });

  it('numérotent les processus du même nom et oublient les terminés', () => {
    const names = [...processInstances(machineAt(1).metrics).keys()];
    expect(names).toEqual(expect.arrayContaining(['Idle', 'svchost', 'svchost#4']));
    expect(findCounter(230, 6)?.read(machineAt(1), 'winmine')).toBeNull();
  });

  it('retrouvent leur chemin', () => {
    const nameOf = (id: number) => (fr.counter as Record<string, string>)[id];
    const choice = { objectId: 238, counterId: 6, instance: TOTAL };
    expect(pathOf(choice, 'PC', nameOf)).toBe('\\\\PC\\Processeur(_Total)\\% Temps processeur');
    expect(parsePath(pathOf(choice, 'PC', nameOf), nameOf)).toEqual(choice);
    expect(parsePath('\\\\PC\\Inconnu\\x', nameOf)).toBeNull();
  });

  it('ne se doublent que si c\'est permis', () => {
    const choice = { objectId: 4, counterId: 40, instance: '' };
    const { list } = addCounters([], [choice], false);
    expect(addCounters(list, [choice], false)).toEqual({ list, hasSkipped: true });
    expect(addCounters(list, [choice], true).list.map(({ color }) => color)).toEqual(['#ff0000', '#00ff00']);
  });
});
