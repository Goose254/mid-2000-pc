import { describe, expect, it } from 'vitest';
import { expandVariables, runCommand, splitCommand } from '../runCommand';

describe('splitCommand', () => {
  it('sépare le programme de ses arguments', () => {
    expect(splitCommand('notepad C:\\a b.txt')).toEqual({ program: 'notepad', args: 'C:\\a b.txt' });
    expect(splitCommand('"C:\\Program Files\\x.exe" -s')).toEqual({ program: 'C:\\Program Files\\x.exe', args: '-s' });
  });
});

it('développe les variables connues seulement', () => {
  expect(expandVariables('%WinDir%\\win.ini')).toBe('C:\\WINDOWS\\win.ini');
  expect(expandVariables('100% %inconnu%')).toBe('100% %inconnu%');
});

it('un nom inconnu n’ouvre rien', () => {
  expect(runCommand('truc')).toBe('missing');
});
