import { describe, expect, it } from 'vitest';
import { NO_RECORDS, recordGame } from '../records';

describe('statistiques du Spider', () => {
  it('compte les séries et garde le meilleur score des parties gagnées', () => {
    let record = NO_RECORDS[1];
    record = recordGame(record, true, 900);
    record = recordGame(record, true, 700);
    record = recordGame(record, false, 1200);
    expect(record).toEqual({ best: 900, won: 2, lost: 1, streak: -1, bestWins: 2, bestLosses: 1 });
  });
});
