import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { clampSeconds, clipStart, EFFECTS, EMPTY_MOVIE, frameAt, insertClip, moveClip, Movie, movieDuration, readMovie, removeClip, TRANSITIONS, updateClip, writeMovie } from '../movie';

const picture = (path: string, seconds = 5) => ({ kind: 'picture' as const, path, seconds, effect: 'none' as const, transition: 'none' as const });
const movie: Movie = ['a', 'b', 'c'].reduce((all, name) => insertClip(all, picture(name)), EMPTY_MOVIE);
const order = ({ clips }: Movie) => clips.map(({ path }) => path).join('');

describe('Windows Movie Maker', () => {
  it('insère, déplace et retire des clips', () => {
    expect(order(movie)).toBe('abc');
    expect(order(insertClip(movie, picture('x'), 1))).toBe('axbc');
    expect(order(moveClip(movie, 1, 3))).toBe('bca');
    expect(order(moveClip(movie, 3, 0))).toBe('cab');
    expect(order(moveClip(movie, 2, 2))).toBe('abc');
    expect(order(removeClip(movie, 2))).toBe('ac');
  });

  it('donne un numéro neuf à chaque clip', () => {
    const { clips } = insertClip(removeClip(movie, 1), picture('x'));
    expect(new Set(clips.map(({ id }) => id)).size).toBe(clips.length);
  });

  it('montre le bon clip à chaque instant', () => {
    expect(frameAt(EMPTY_MOVIE, 0)).toBeNull();
    expect(movieDuration(movie)).toBe(15);
    expect(clipStart(movie, 2)).toBe(10);
    expect(frameAt(movie, 4.9)?.index).toBe(0);
    expect(frameAt(movie, 5)?.index).toBe(1);
    expect(frameAt(movie, 99)).toMatchObject({ index: 2, progress: 1 });
  });

  it('laisse voir le clip précédent pendant la transition seulement', () => {
    const fading = updateClip(updateClip(movie, 1, { transition: 'fade' }), 2, { transition: 'fade' });
    expect(frameAt(fading, 0.5)?.previous).toBeNull();
    expect(frameAt(fading, 5.5)).toMatchObject({ previous: { path: 'a' }, transition: 0.5 });
    expect(frameAt(fading, 6)?.previous).toBeNull();
  });

  it('borne la durée d’un clip', () => {
    expect([0, 3.1, 1000].map(clampSeconds)).toEqual([1, 3, 60]);
  });

  it('relit ce qu’il écrit et refuse le reste', () => {
    const complete = { ...movie, music: 'C:\\a.mid' };
    expect(readMovie(writeMovie(complete))).toEqual(complete);
    for (const content of ['', 'bonjour', '{}', 'null', '{"format":"mswmm","clips":[{"id":1}]}']) expect(() => readMovie(content)).toThrow();
  });

  it('nomme tous ses effets et ses transitions', () => {
    for (const effect of EFFECTS) expect(i18n.exists(`MovieMaker:effect.${effect}`)).toBe(true);
    for (const transition of TRANSITIONS) expect(i18n.exists(`MovieMaker:transition.${transition}`)).toBe(true);
  });
});
