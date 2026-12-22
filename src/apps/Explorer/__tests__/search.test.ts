import { beforeEach, describe, expect, it } from 'vitest';
import { useFsStore } from '@/common/fs';
import type { SearchQuery } from '../locations';
import { searchFiles } from '../search';

const fs = () => useFsStore.getState();
const search = (criteria: Partial<SearchQuery>, showHidden = false) =>
  searchFiles({ name: '', text: '', folder: 'C:\\essai', modified: 'any', ...criteria }, showHidden)
    .map(({ name }) => name)
    .sort();

beforeEach(() => {
  fs().reset();
  fs().mkdir('C:\\essai\\photos', { recursive: true });
  fs().writeFile('C:\\essai\\Liste.txt', 'Acheter du PAIN');
  fs().writeFile('C:\\essai\\photos\\liste.jpg', 'builtin:ribbons');
  fs().writeFile('C:\\essai\\photos\\air.mid', 'builtin:ode');
});

describe('recherche de fichiers', () => {
  it('trouve un morceau du nom, dans les sous-dossiers aussi', () => {
    expect(search({ name: 'liste' })).toEqual(['Liste.txt', 'liste.jpg']);
    expect(search({ name: 'photo' })).toEqual(['photos']);
  });

  it('comprend les jokers et plusieurs motifs', () => {
    expect(search({ name: '*.txt' })).toEqual(['Liste.txt']);
    expect(search({ name: 'air.*; *.txt' })).toEqual(['Liste.txt', 'air.mid']);
    expect(search({ name: 'l?ste.jpg' })).toEqual(['liste.jpg']);
  });

  it('cherche dans le texte et par famille', () => {
    expect(search({ text: 'pain' })).toEqual(['Liste.txt']);
    expect(search({ kinds: ['pictures'] })).toEqual(['liste.jpg']);
    expect(search({ kinds: ['music', 'documents'] })).toEqual(['Liste.txt', 'air.mid']);
  });

  it('ignore les éléments cachés, sauf demande, et un dossier disparu', () => {
    fs().setAttributes('C:\\essai\\Liste.txt', { hidden: true });
    expect(search({ name: '*.txt' })).toEqual([]);
    expect(search({ name: '*.txt' }, true)).toEqual(['Liste.txt']);
    expect(search({ folder: 'C:\\absent' })).toEqual([]);
  });
});
