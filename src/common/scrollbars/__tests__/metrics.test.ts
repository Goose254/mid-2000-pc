import { describe, expect, it } from 'vitest';
import { SCROLLBAR_SIZE, scrollAt, thumbOf } from '../metrics';

describe('thumbOf', () => {
  it('ne montre pas de curseur quand rien ne dépasse', () => {
    expect(thumbOf(200, 0, 0).size).toBe(0);
  });

  it('ne montre pas de curseur dans une zone trop courte', () => {
    expect(thumbOf(3 * SCROLLBAR_SIZE - 1, 500, 0).size).toBe(0);
  });

  it('occupe la moitié de la piste quand la moitié du contenu se voit', () => {
    expect(thumbOf(234, 234, 0)).toEqual({ size: 100, offset: 0 });
  });

  it('touche le bas de la piste à la fin du contenu', () => {
    expect(thumbOf(234, 234, 234)).toEqual({ size: 100, offset: 100 });
  });

  it('garde une taille que la souris peut attraper', () => {
    expect(thumbOf(200, 100000, 0).size).toBe(SCROLLBAR_SIZE);
  });

  it('reste dans la piste quand le navigateur dépasse les bornes', () => {
    expect(thumbOf(234, 234, -50).offset).toBe(0);
    expect(thumbOf(234, 234, 900).offset).toBe(100);
  });
});

describe('scrollAt', () => {
  it("est l'inverse de thumbOf", () => {
    const { offset } = thumbOf(234, 234, 117);
    expect(scrollAt(234, 234, offset)).toBe(117);
  });

  it('borne le défilement', () => {
    expect(scrollAt(234, 234, -20)).toBe(0);
    expect(scrollAt(234, 234, 500)).toBe(234);
  });
});
