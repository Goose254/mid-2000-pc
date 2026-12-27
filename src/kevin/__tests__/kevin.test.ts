import { readFile } from 'node:fs/promises';

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/i18n';
import { Shell } from '@/apps/CommandPrompt/shell';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { fetchPage } from '@/apps/InternetExplorer/sites';
import { fromText } from '@/apps/WordPad/richText';
import { writeRtf } from '@/apps/WordPad/rtf';
import { programAt } from '@/apps/Programs/exe/programFile';
import { sendAndReceive, useMailStore } from '@/apps/Mail/mailStore';
import { startupItems } from '@/apps/SystemTools/startupItems';
import type { Settings } from '@/apps/SystemRestore/restore';
import { FsFolderNode, PersistedFs, useFsStore } from '@/common/fs';
import { setMachine } from '@/common/network/machine';
import { useMessagesStore } from '@/common/network/messages';
import { FRIENDS } from '@/common/stores/contactsStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useServicesStore } from '@/common/stores/servicesStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { letHimIn, pass, TWENTY_MINUTES, useCountdownStore } from '../countdown';
import { essayFile, ESSAYS, NOTE, SITE_FOLDER } from '../papers';
import { guiltyComputer } from '../prepare';
import { publish } from '../site';
import { bulletin, codesFile, essays, essayState, gameFiles, inspect, trashed } from '../verdict';
import { changeVisit, finish, readVisit } from '../visit';

const NOW = Date.UTC(2006, 2, 5, 15);
const DOCUMENTS = 'C:\\Mes documents';
const storage = () => {
  const values: Record<string, string> = {};
  return Object.defineProperties(values, {
    getItem: { value: (key: string) => values[key] ?? null },
    setItem: { value: (key: string, value: string) => void (values[key] = value) },
    removeItem: { value: (key: string) => void delete values[key] },
  });
};

let made: { disk: PersistedFs; settings: Settings };
/** L'état de son ordinateur, comme s'il venait de s'allumer. */
const turnOn = () => {
  const { disk, settings } = structuredClone(made);
  const read = (name: string) => JSON.parse(settings[`mid-2000-pc-${name}-v1`] ?? '{}');
  useFsStore.setState({ root: disk.root as FsFolderNode, trash: disk.trash, media: [] });
  useDisplayStore.setState((state) => ({ settings: { ...state.settings, ...read('display') } }));
  useServicesStore.setState({ settings: read('services') });
  useWebStore.setState(read('browser'));
  useMessagesStore.setState({ messages: [] });
  useWindowsStore.getState().resetWindows();
  useCountdownStore.setState({ left: TWENTY_MINUTES, report: null });
};

beforeAll(async () => {
  await i18n.changeLanguage('fr');
  vi.stubGlobal('window', { localStorage: storage() });
  vi.stubGlobal('fetch', async (path: string) => new Response(await readFile(`.${path}`)));
  made = await guiltyComputer(NOW);
});
beforeEach(() => {
  vi.stubGlobal('window', { localStorage: storage() });
  setMachine('bureau');
  turnOn();
});

const fs = () => useFsStore.getState();
const essayPath = (id: (typeof ESSAYS)[number]) => `${DOCUMENTS}\\${essayFile(id).name}`;
const removeGame = () => {
  fs().deletePermanently('C:\\Program Files\\DOOM Shareware');
  gameFiles().forEach(({ path }) => fs().exists(path) && fs().deletePermanently(path));
};
const forget = (test: RegExp) => useWebStore.getState().removeVisits(useWebStore.getState().visits.filter(({ title, url }) => test.test(title + url)).map(({ url }) => url));
/** Tout ce que demande sa note, et ce qu'elle oublie. */
const tidyUp = () => {
  removeGame();
  for (const path of [NOTE(), codesFile()!.path, bulletin('fake')!.path, essayPath('draft'), essayPath('doom')]) fs().deletePermanently(path);
  fs().emptyTrash();
  forget(/doom|signature/i);
  useDisplayStore.getState().change({ wallpaper: 'bliss' });
};
const conclude = (path: string) => {
  const text = i18n.t('kevin:essay.good.text').replace('(à faire)', "L'eau de nos montagnes fait encore marcher les usines, et ma chambre.");
  fs().writeFile(path, writeRtf(fromText(text)));
};

describe('ordinateur de Kévin', () => {
  it('arrive avec tout ce qu’il a à cacher', () => {
    expect(inspect()).toEqual({ outcome: 'caught', findings: ['note', 'game', 'codes', 'fake', 'trash', 'history', 'essayDraft', 'wallpaper', 'noReport'] });
    expect(startupItems().map(({ name }) => name)).toContain('PAPA');
    expect(trashed()).toBe('excuse');
  });

  it('a le vrai DOOM, installé comme par son programme d’installation', () => {
    const [program] = JSON.parse(made.settings['mid-2000-pc-programs-v1']).programs;
    expect(program.files.every((path: string) => fs().exists(path))).toBe(true);
    expect(programAt(program.exe)?.about.id).toBe('doom');
    expect(program.size).toBeGreaterThan(4_000_000);
  });

  it('trois exposés, dont un seul est bon', () => {
    expect(essays().map(essayState)).toEqual(['draft', 'doom', 'open']);
    conclude(essayPath('good'));
    expect(essays().map(essayState)).toEqual(['draft', 'doom', 'good']);
  });
});

describe('ce que trouve son père', () => {
  it('rien, quand tout est rangé', () => {
    tidyUp();
    expect(inspect()).toEqual({ outcome: 'fooled', findings: ['essayOpen', 'noReport'] });
  });

  it('un historique vide l’inquiète', () => {
    tidyUp();
    useWebStore.getState().clearHistory();
    expect(inspect().outcome).toBe('suspicious');
  });

  it('un message de Kévin resté à l’écran suffit', () => {
    tidyUp();
    useMessagesStore.setState({ messages: [{ from: 'SOPHIE', to: 'KEVIN', text: 'VOITURE', time: NOW }] });
    expect(inspect()).toMatchObject({ outcome: 'caught', findings: expect.arrayContaining(['message']) });
  });

  it('le bon exposé sur le Bureau passe avant les brouillons', () => {
    fs().move(essayPath('good'), SPECIAL_PATHS.desktop);
    expect(essayState(essays()[0])).toBe('open');
  });

  it('rien n’est caché et l’exposé est fini : il s’assoit et joue', () => {
    fs().deletePermanently(bulletin('fake')!.path);
    fs().restore(fs().trash.find(({ node }) => node.name.startsWith('bulletin'))!.id);
    fs().emptyTrash();
    fs().deletePermanently(essayPath('draft'));
    fs().deletePermanently(essayPath('doom'));
    conclude(essayPath('good'));
    expect(inspect()).toMatchObject({ outcome: 'honest', findings: expect.arrayContaining(['game', 'real']) });
  });

  it('des fichiers cachés lui échappent', () => {
    tidyUp();
    fs().writeFile(`${DOCUMENTS}\\codes DOOM.txt`, 'iddqd');
    expect(inspect().outcome).toBe('caught');
    fs().setAttributes(`${DOCUMENTS}\\codes DOOM.txt`, { hidden: true });
    expect(inspect().outcome).toBe('fooled');
  });
});

describe('les vingt minutes', () => {
  beforeEach(() => {
    setMachine('kevin');
    changeVisit({ isPrepared: true });
  });
  const texts = () => useMessagesStore.getState().messages.map(({ text }) => text);

  it('Kévin fait le guet, puis son père entre', () => {
    for (let second = 0; second < TWENTY_MINUTES - 1; second += 1) pass(1);
    expect(texts()).toHaveLength(5);
    expect(texts()[3]).toMatch(/^VOITURE/);
    expect(useCountdownStore.getState().report).toBeNull();
    pass(1);
    expect(useCountdownStore.getState().report?.findings).toContain('message');
    expect(fs().exists('C:\\Program Files\\PAPA')).toBe(false);
    expect(readVisit()).toMatchObject({ isHere: true, isPrepared: false });
  });

  it('un onglet endormi ne fait pas passer le temps', () => {
    pass(600);
    expect(useCountdownStore.getState().left).toBe(TWENTY_MINUTES - 2);
  });

  it('on peut le faire venir plus tôt', () => {
    letHimIn();
    expect(useCountdownStore.getState().left).toBe(20);
    letHimIn();
    expect(texts()).toHaveLength(1);
  });

  it('sans le service Affichage des messages, personne ne prévient', () => {
    useServicesStore.setState({ settings: { states: { Messenger: { startup: 'disabled', isRunning: false } } } });
    letHimIn();
    expect(texts()).toEqual([]);
  });
});

describe('ses lettres', () => {
  const inbox = () => useMailStore.getState().settings.messages.filter(({ from, folder }) => from === FRIENDS.kevin && folder === 'inbox');
  beforeEach(() => useMailStore.setState({ settings: { messages: [], coming: [], isSeeded: true, hasPageNews: true, hasFloppyNews: true } }));

  it('appelle au secours, une seule fois', () => {
    sendAndReceive();
    sendAndReceive();
    expect(inbox().map(({ subject, isAboutComputer }) => [subject, isAboutComputer])).toEqual([['AU SECOURS mon père rentre', true]]);
  });

  it('raconte ce que son père a vu, et demande de revenir', () => {
    changeVisit({ letters: [] });
    finish({ outcome: 'caught', findings: ['codes', 'trash'] }, Date.now() - 60_000);
    sendAndReceive();
    expect(inbox()[0].body).toMatch(/codes DOOM à table[\s\S]*la Corbeille/);
    expect(inbox()[0].isAboutComputer).toBe(true);
    expect(readVisit().isHere).toBe(true);
  });

  it('offre ses codes quand tout s’est bien passé', () => {
    changeVisit({ letters: [] });
    finish({ outcome: 'honest', findings: ['game', 'real'] }, Date.now() - 60_000);
    sendAndReceive();
    expect(inbox()[0].attachments[0]).toMatchObject({ name: 'codes DOOM.txt', content: expect.stringContaining('iddqd') });
    expect(readVisit().isHere).toBe(false);
  });
});

describe('sa page perso', () => {
  const page = async () => (await fetchPage('http://membres.toile2000.pc/kevin/')) as unknown as { html: string };
  const online = () => vi.waitFor(() => expect(readVisit().letters.map(({ kind }) => kind)).toContain('site'));

  it('part en ligne par son fichier de commandes, et change dans Internet Explorer', async () => {
    const index = `${SITE_FOLDER()}\\index.html`;
    fs().writeFile(index, fs().readFile(index).replace(/<h1[\s\S]*?<\/h1>/i, '<h1>PIXEL A PRIS LE POUVOIR</h1>'));
    const { text, ask } = new Shell().run(`"${SITE_FOLDER()}\\mettre en ligne.bat"`);
    expect(text).toContain('230 User kevin logged in.');
    expect(text).toContain('226 Transfer complete.');
    expect(text).not.toContain('pixel\n');
    expect(ask?.isAnyKey).toBe(true);
    await online();
    const { html } = await page();
    expect(html).toContain('PIXEL A PRIS LE POUVOIR');
    expect(html).not.toMatch(/#echo|\{\{/);
  });

  it('la même page ne change rien', async () => {
    expect(await publish(fs().readFile(`${SITE_FOLDER()}\\index.html`))).toBe(false);
  });

  it('ftp se conduit aussi à la main, et refuse un mauvais mot de passe', () => {
    let result = new Shell(SITE_FOLDER()).run('ftp membres.toile2000.pc');
    const type = (reply: string) => (result = result.ask!.answer(reply));
    type('kevin');
    expect(type('1234').text).toContain('530 Login incorrect.');
    expect(type('put index.html').text).toContain('530 Please login');
    expect(type('bye').ask).toBeUndefined();
    expect(new Shell().run('ftp exemple.fr').text).toContain('exemple.fr');
  });
});
