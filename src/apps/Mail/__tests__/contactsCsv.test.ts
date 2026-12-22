import { describe, expect, it } from 'vitest';
import { readCsv, writeCsv } from '../contactsCsv';

const HEADERS = ['Nom', 'Adresse', 'Domicile', 'Bureau', 'Notes'];

describe('contacts en CSV', () => {
  it('se relisent tels quels', () => {
    const contact = { name: 'Zoé "Zo" ; fils', address: 'zoe@toile2000.pc', homePhone: '01 02', workPhone: '', notes: 'deux\nlignes' };
    expect(readCsv(writeCsv([{ id: '1', ...contact }], HEADERS))).toEqual([contact]);
  });

  it('acceptent la virgule et laissent les lignes vides', () => {
    expect(readCsv('Name,Address\nAnna,anna@a.pc\n,\n,bob@b.pc').map(({ name, address }) => [name, address])).toEqual([
      ['Anna', 'anna@a.pc'],
      ['bob@b.pc', 'bob@b.pc'],
    ]);
    expect(readCsv('')).toEqual([]);
  });
});
