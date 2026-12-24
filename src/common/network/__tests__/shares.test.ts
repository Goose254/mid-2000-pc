import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { Shell } from '@/apps/CommandPrompt/shell';
import { drives, driveLabel, locationTitle, parentLocation } from '@/apps/Explorer/model';
import { hostItems, systemItems } from '@/apps/Explorer/systemFolders';
import { applySharing, sharingOf } from '@/components/organisms/PropertiesDialog/sharing';
import { FsError, getParentPath, isRoot, normalizePath, useFsStore } from '../../fs';
import { onNetworkWrite } from '../../fs/fsStore';
import { createInitialFs } from '../../fs/persistence';
import { applyChanges, diffFolder, findShares, FsChange } from '../../fs/shares';
import { cloneNode, createFileNode, createFolderNode } from '../../fs/tree';
import type { FsFolderNode } from '../../fs';
import { useSecurityStore } from '../../stores/securityStore';
import { useServicesStore } from '../../stores/servicesStore';
import { writeStored } from '../../utils/storage';
import { LINK } from '../link';
import { mapDrive, unmapDrive } from '../shares';

const fs = () => useFsStore.getState();
const codeOf = (action: () => unknown): string | undefined => {
  try {
    action();
  } catch (error) {
    return error instanceof FsError ? error.code : String(error);
  }
};

/** Disque de SALON, et les différences qu'il reçoit d'ici. */
let salon: FsFolderNode;
let sent: { share: string; changes: FsChange[] }[] = [];
const sharesOfSalon = () => findShares(salon).map(({ folder }) => folder);
const showSalon = () => fs().setNetwork({ selfNames: ['PC-2005', '192.168.1.10'], names: ['SALON', '192.168.1.11'], shares: sharesOfSalon().map((folder) => cloneNode(folder) as FsFolderNode) });

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  const storage: Record<string, string> = {};
  vi.stubGlobal('window', {
    localStorage: Object.defineProperties(storage, {
      getItem: { value: (key: string) => storage[key] ?? null },
      setItem: { value: (key: string, value: string) => { storage[key] = value; } },
      removeItem: { value: (key: string) => { delete storage[key]; } },
    }),
  });
  writeStored(LINK.power, { power: 'up', since: 0, userName: null }, 'salon');
  fs().reset();
  salon = createInitialFs('salon').root;
  sent = [];
  onNetworkWrite((share, changes) => sent.push({ share, changes }));
  showSalon();
});

afterEach(() => {
  onNetworkWrite(() => undefined);
  fs().setNetwork({ names: [], shares: [], drives: {} });
  useServicesStore.setState((state) => ({ settings: { ...state.settings, states: {} } }));
  vi.unstubAllGlobals();
});

describe('chemins du réseau', () => {
  it('commencent par un ordinateur et son partage', () => {
    expect(normalizePath('//salon/SharedDocs/a/../b/')).toBe('\\\\SALON\\SharedDocs\\b');
    expect(isRoot('\\\\SALON\\SharedDocs')).toBe(true);
    expect(getParentPath('\\\\SALON\\SharedDocs\\b')).toBe('\\\\SALON\\SharedDocs');
    expect(getParentPath('\\\\SALON\\SharedDocs')).toBeNull();
    expect(() => normalizePath('\\\\SALON')).toThrow(FsError);
    expect(() => normalizePath('\\\\SALON\\SharedDocs\\..')).toThrow(FsError);
  });
});

describe('différences d’un partage', () => {
  it('refont chez l’autre ce qui a été fait ici, même appliquées deux fois', () => {
    const before = createFolderNode('Partage', 1);
    const [text, folder] = [createFileNode('a.txt', 'un', 1), createFolderNode('Photos', 1)];
    before.children = [text, folder, createFileNode('b.txt', 'deux', 1)];
    const after = cloneNode(before) as FsFolderNode;
    // a.txt déplacé dans Photos, elle-même renommée ; b.txt supprimé ; c.txt créé.
    const [movedText, photos] = after.children as [typeof text, FsFolderNode];
    photos.name = 'Vacances';
    photos.children = [movedText];
    after.children = [photos, createFileNode('c.txt', 'trois', 2)];

    const changes = diffFolder(before, after);
    applyChanges(before, changes);
    applyChanges(before, changes);
    expect(before.children.map(({ name }) => name).sort()).toEqual(['Vacances', 'c.txt']);
    expect((before.children.find(({ name }) => name === 'Vacances') as FsFolderNode).children).toEqual([text]);
    expect(diffFolder(before, before)).toEqual([]);
  });

  it('oublient ce qui a disparu chez le propriétaire', () => {
    const shared = createFolderNode('Partage', 1);
    applyChanges(shared, [{ kind: 'put', parentId: 'disparu', node: createFileNode('a.txt', '', 1) }, { kind: 'remove', id: 'inconnu' }]);
    expect(shared.children).toEqual([]);
  });
});

describe('dossiers partagés de l’autre ordinateur', () => {
  it('se lisent et s’écrivent comme le disque, et ce qu’on y fait lui parvient', () => {
    expect(fs().readFile('\\\\salon\\shareddocs\\Courses.txt')).toContain('pain');
    fs().writeFile('\\\\SALON\\SharedDocs\\note.txt', 'à table');
    fs().copy('\\\\SALON\\SharedDocs\\Courses.txt', 'C:\\');
    expect(fs().exists('C:\\Courses.txt')).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0].share).toBe('SharedDocs');
    applyChanges(sharesOfSalon()[0], sent[0].changes);
    expect(sharesOfSalon()[0].children.map(({ name }) => name)).toContain('note.txt');
  });

  it('refusent l’écriture s’ils ne l’autorisent pas, et ne répondent plus une fois l’ordinateur éteint', () => {
    sharesOfSalon()[0].share!.isWritable = false;
    showSalon();
    expect(codeOf(() => fs().writeFile('\\\\SALON\\SharedDocs\\note.txt', ''))).toBe('EACCES');
    expect(codeOf(() => fs().remove('\\\\SALON\\SharedDocs\\Courses.txt'))).toBe('EACCES');
    expect(sent).toEqual([]);
    fs().setNetwork({ shares: [] });
    expect(fs().exists('\\\\SALON\\SharedDocs')).toBe(false);
    expect(codeOf(() => fs().readDir('\\\\SALON\\SharedDocs'))).toBe('ENETPATH');
  });

  it('ne passent pas par la Corbeille', () => {
    fs().remove('\\\\SALON\\SharedDocs\\Courses.txt');
    expect(fs().trash).toEqual([]);
    expect(sent[0].changes).toEqual([{ kind: 'remove', id: expect.any(String) }, expect.objectContaining({ kind: 'set' })]);
  });

  it('se voient dans les Favoris réseau et sous leur ordinateur', () => {
    expect(systemItems('networkPlaces', 'connected').map(({ label }) => label)).toEqual(['SharedDocs sur PC-2005', 'SharedDocs sur SALON']);
    expect(hostItems('SALON').map(({ label }) => label)).toEqual(['SharedDocs']);
    expect(parentLocation({ kind: 'folder', path: '\\\\SALON\\SharedDocs' })).toEqual({ kind: 'host', name: 'SALON' });
    expect(locationTitle({ kind: 'folder', path: '\\\\SALON\\SharedDocs' })).toBe('SharedDocs sur SALON');
    // Son service « Serveur » arrêté, SALON ne partage plus rien.
    writeStored('mid-2000-pc-services-v1', { states: { lanmanserver: { isRunning: false, startup: 'manual' } } }, 'salon');
    expect(hostItems('SALON')).toEqual([]);
  });
});

describe('partages de cet ordinateur', () => {
  it('se règlent par dossier ; copié ou déplacé, un dossier n’est plus partagé', () => {
    fs().mkdir('C:\\Jeux');
    useSecurityStore.getState().change({ exceptions: { ...useSecurityStore.getState().settings.exceptions, fileSharing: false } });
    expect(sharingOf('C:\\Jeux')).toEqual({ isShared: false, name: 'Jeux', isWritable: false });
    expect(applySharing('C:\\Jeux', { isShared: true, name: 'a/b', isWritable: false })).toContain("n'est pas valide");
    expect(applySharing('C:\\Jeux', { isShared: true, name: 'shareddocs', isWritable: false })).toBe('Ce nom de partage existe déjà.');
    expect(applySharing('C:\\Jeux', { isShared: true, name: 'Jeux', isWritable: true })).toBeNull();
    expect(useSecurityStore.getState().settings.exceptions.fileSharing).toBe(true);
    expect(fs().stat('\\\\PC-2005\\Jeux')?.isShared).toBe(true);

    fs().mkdir('C:\\Autre');
    fs().copy('C:\\Jeux', 'C:\\Autre');
    expect(sharingOf('C:\\Autre\\Jeux').isShared).toBe(false);
    fs().move('C:\\Jeux', 'C:\\WINDOWS');
    expect(findShares(fs().root).map(({ folder }) => folder.share.name)).toEqual(['SharedDocs']);
  });

  it('reçoivent ce que fait l’autre ordinateur, sauf en lecture seule', () => {
    const [{ folder }] = findShares(fs().root);
    const change: FsChange = { kind: 'put', parentId: folder.id, node: createFileNode('reçu.txt', 'ok', 1) };
    fs().receiveChanges('SharedDocs', [change]);
    expect(fs().readFile('C:\\Documents and Settings\\All Users\\reçu.txt')).toBe('ok');
    fs().setShare('C:\\Documents and Settings\\All Users', { name: 'SharedDocs', isWritable: false });
    fs().receiveChanges('SharedDocs', [{ kind: 'remove', id: change.node.id }]);
    expect(fs().exists('C:\\Documents and Settings\\All Users\\reçu.txt')).toBe(true);
  });
});

describe('lecteurs réseau', () => {
  it('donnent une lettre à un dossier partagé', () => {
    mapDrive('Z:', '\\\\SALON\\SharedDocs\\Images partagées', false);
    fs().writeFile('Z:\\plage.txt', 'soleil');
    expect(fs().readFile('\\\\SALON\\SharedDocs\\Images partagées\\plage.txt')).toBe('soleil');
    const drive = drives().find(({ target }) => target);
    expect(drive && driveLabel(drive)).toBe("Images partagées sur 'SALON' (Z:)");
    fs().setNetwork({ shares: [] });
    expect(drives().find(({ target }) => target)?.location).toBeNull();
    unmapDrive('Z:');
    expect(codeOf(() => fs().readDir('Z:\\'))).toBe('EINVAL');
  });
});

describe('Invite de commandes', () => {
  const run = (line: string): string => shell.run(line).text ?? '';
  let shell: Shell;
  beforeEach(() => {
    shell = new Shell();
  });

  it('net view, net use et les chemins \\\\SALON', () => {
    expect(run('net view \\\\SALON')).toMatch(/SharedDocs\s+Disque/);
    expect(run('dir \\\\SALON\\SharedDocs')).toContain('Courses.txt');
    expect(run('type \\\\SALON\\SharedDocs\\Courses.txt')).toContain('pain');
    expect(run('dir \\\\CUISINE\\x')).toBe("Le chemin réseau n'a pas été trouvé.");
    expect(run('cd \\\\SALON\\SharedDocs')).toContain('UNC');
    expect(run('net use')).toContain('La liste est vide.');
    expect(run('net use * \\\\salon\\SharedDocs')).toContain('Le lecteur Z: est maintenant connecté à \\\\SALON\\SharedDocs.');
    expect(run('net use Z: \\\\SALON\\SharedDocs')).toContain('Nom de périphérique local déjà utilisé.');
    expect(run('net use Y: \\\\SALON\\Rien')).toContain('Nom de réseau introuvable.');
    expect(run('net use')).toMatch(/OK\s+Z:\s+\\\\SALON\\SharedDocs/);
    run('z:');
    expect(run('dir')).toContain('Courses.txt');
    run('c:');
    expect(run('net use z: /delete')).toBe('Z: a été supprimé.');
    expect(run('z:')).toBe('Le lecteur spécifié est introuvable.');
  });

  it('net share partage un dossier et le retire', () => {
    run('md C:\\Jeux');
    expect(run('net share Jeux=C:\\Jeux')).toBe('Jeux a été partagé.');
    expect(run('net share')).toMatch(/Jeux\s+C:\\Jeux/);
    expect(run('net share Jeux=C:\\Jeux')).toContain('Ce nom de partage existe déjà.');
    expect(run('net share X=C:\\Rien')).toContain("n'existe pas");
    expect(run('net share Jeux /delete')).toBe('Jeux a été supprimé.');
    expect(run('net share Jeux /delete')).toContain("Cette ressource partagée n'existe pas.");
  });
});
