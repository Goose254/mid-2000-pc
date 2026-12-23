import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { useFsStore } from '@/common/fs';
import { findTarget, writeShortcut } from '../shortcut';

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  useFsStore.getState().reset();
});

describe('cible d’un raccourci', () => {
  it('reconnaît un programme par son nom, un chemin et une adresse', () => {
    expect(findTarget('notepad')).toEqual({ target: 'C:\\WINDOWS\\system32\\notepad.exe', name: 'Bloc-notes' });
    expect(findTarget('"%windir%"')).toEqual({ target: 'C:\\WINDOWS', name: 'WINDOWS' });
    expect(findTarget('http://www.toile2000.pc/forum')).toEqual({ target: 'http://www.toile2000.pc/forum', name: 'toile2000.pc' });
  });

  it('refuse ce qui n’existe pas', () => {
    expect(findTarget('inconnu.exe')).toBeNull();
    expect(findTarget('C:\\rien')).toBeNull();
    expect(findTarget('  ')).toBeNull();
  });

  it('s’écrit sur le Bureau par défaut', () => {
    writeShortcut('', 'Essai', 'C:\\WINDOWS');
    expect(useFsStore.getState().readFile('C:\\Documents and Settings\\Utilisateur\\Bureau\\Essai.lnk')).toBe('C:\\WINDOWS');
  });
});
