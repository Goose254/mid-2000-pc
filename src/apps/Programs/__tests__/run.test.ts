import { describe, expect, it } from 'vitest';
import { FAULT_CODES, faultAddress } from '../runtime/faults';
import type { Call, ProgramEvent } from '../runtime/protocol';
import { applyCall, EMPTY_VIEW, parseFilters, ProgramView, withValue } from '../runtime/view';
import { startProgram } from './programs';

const show = (calls: Call[]): ProgramView => calls.reduce(applyCall, EMPTY_VIEW);
const byText = (view: ProgramView, text: string): number => view.controls.find((control) => control.text === text)!.id;
const command = (view: ProgramView, label: string): ProgramEvent => ({
  kind: 'command',
  id: view.menus.flatMap(({ items }) => items).find((item) => item?.label === label)!.id,
});
const mouse = (action: 0 | 1 | 2, x: number, y: number): ProgramEvent => ({ kind: 'mouse', id: 1, b: action, c: x, d: y });

describe('exécution d’un programme', () => {
  it('ouvre sa fenêtre, ses menus et ses contrôles', async () => {
    const { calls } = await startProgram('souffrepc');
    const view = show(calls());
    expect(view.title).toBe('SouffrePC');
    expect(view.size).not.toBeNull();
    expect(view.menus[0].label).toBe('Fichier');
    expect(view.controls.some(({ kind }) => kind === 'surface')).toBe(true);
  });

  it('parle la langue de Windows', async () => {
    const { calls } = await startProgram('rondepi');
    expect(show(calls()).title).toBe('Sans titre - Rondépi');
  });

  it('réserve vraiment la mémoire qu’il annonce', async () => {
    const { host, calls, messages, send } = await startProgram('souffrepc');
    const memory = () => {
      host.ping();
      const last = messages[messages.length - 1];
      return last.type === 'pong' ? last.memory : 0;
    };
    const before = memory();
    send({ kind: 'click', id: byText(show(calls()), 'Manger 16 Mo') });
    expect(memory() - before).toBeGreaterThanOrEqual(16 * 1024 * 1024);
  });

  it('retrouve ses réglages', async () => {
    const { calls } = await startProgram('souffrepc', { Record: '321' });
    expect(show(calls()).status!.join(' ')).toContain('321');
  });

  it.each([
    ['Diviser par zéro', 'divideByZero', '0xc0000094'],
    ['Lire à côté de la mémoire', 'accessViolation', '0xc0000005'],
  ])('« %s » plante pour de vrai', async (button, kind, code) => {
    const { calls, messages, send } = await startProgram('souffrepc');
    send({ kind: 'click', id: byText(show(calls()), button) });
    const last = messages[messages.length - 1];
    expect(last).toMatchObject({ type: 'crash', fault: { kind } });
    if (last.type !== 'crash') return;
    expect(FAULT_CODES[last.fault.kind]).toBe(code);
    expect(faultAddress(last.fault)).toMatch(/^0x0040[0-9a-f]{4}$/);
    // Un programme planté ne répond plus à rien.
    expect(send({ kind: 'close' })).toEqual([]);
  });

  it('signale un module qui demande une fonction inconnue', async () => {
    const { ProgramHost } = await import('../runtime/ProgramHost');
    // Module minimal qui importe `xp.inconnue`.
    const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 2, 15, 1, 2, 120, 112, 8, 105, 110, 99, 111, 110, 110, 117, 101, 0, 0]);
    const messages: unknown[] = [];
    await new ProgramHost((message) => messages.push(message)).load({ bytes, document: '', isFrench: true, settings: {} });
    expect(messages).toMatchObject([{ type: 'crash', fault: { kind: 'missingImport' } }]);
  });
});

describe('Rondépi', () => {
  it('trace un rond à la souris, l’enregistre et le relit', async () => {
    const { calls, send } = await startProgram('rondepi');
    send(mouse(0, 220, 220));
    send(mouse(1, 280, 220));
    send(mouse(2, 330, 220));
    let view = show(calls());
    expect(view.controls.find(({ kind }) => kind === 'list')!.items).toEqual(['Rond de 80 m']);
    expect(view.title).toBe('Sans titre * - Rondépi');
    // Aire d'un disque de 40 m de rayon : 5 027 m².
    const area = Number(view.status![0].replace(/m².*/, '').replace(/\D/g, ''));
    expect(area).toBeGreaterThan(4950);
    expect(area).toBeLessThan(5100);

    const [dialog] = send(command(view, 'Enregistrer'));
    expect(dialog).toMatchObject({ name: 'chooseFile', isSave: true, fileName: 'Sans titre.rde' });
    const saved = send({ kind: 'chosen', id: (dialog as { id: number }).id, b: 1, data: 'C:\\essai.rde' }).find((call) => call.name === 'writeFile');
    if (saved?.name !== 'writeFile') throw new Error('Rien n’a été écrit');
    expect(saved.path).toBe('C:\\essai.rde');
    send({ kind: 'written', id: saved.id });
    view = show(calls());
    expect(view.title).toBe('essai.rde - Rondépi');

    const other = await startProgram('rondepi', {}, 'C:\\essai.rde');
    const read = other.calls().find((call) => call.name === 'readFile');
    if (read?.name !== 'readFile') throw new Error('Le document n’est pas lu');
    other.send({ kind: 'read', id: read.id, data: saved.data });
    view = show(other.calls());
    expect(view.title).toBe('essai.rde - Rondépi');
    expect(view.controls.find(({ kind }) => kind === 'list')!.items).toEqual(['Rond de 80 m']);
  });

  it('refuse un document abîmé sans planter', async () => {
    const { calls, send, messages } = await startProgram('rondepi', {}, 'C:\\x.rde');
    const read = calls().find((call) => call.name === 'readFile') as { id: number };
    const answer = send({ kind: 'read', id: read.id, data: 'RONDEPI 1\r\nrond 1 2 NaN' });
    expect(answer.some((call) => call.name === 'message' && call.text.includes('abîmé'))).toBe(true);
    expect(messages.some(({ type }) => type === 'crash')).toBe(false);
  });

  it('enregistre une photo BMP en 256 couleurs', async () => {
    const { calls, send } = await startProgram('rondepi');
    send(command(show(calls()), 'La roue'));
    const dialog = send(command(show(calls()), 'Photo aérienne...')).find((call) => call.name === 'chooseFile');
    expect(dialog).toMatchObject({ fileName: 'C:\\Mes documents\\Mes images\\Sans titre.bmp' });
    const photo = send({ kind: 'chosen', id: (dialog as { id: number }).id, b: 1, data: 'C:\\photo.bmp' }).find((call) => call.name === 'writeFile');
    if (photo?.name !== 'writeFile') throw new Error('Pas de photo');
    const header = new DataView(photo.data.buffer, photo.data.byteOffset);
    expect(String.fromCharCode(...photo.data.subarray(0, 2))).toBe('BM');
    expect(header.getUint32(2, true)).toBe(photo.data.length);
    expect([header.getUint32(18, true), header.getUint32(22, true), header.getUint16(28, true)]).toEqual([640, 640, 8]);
    expect(new Set(photo.data.subarray(1078)).size).toBeGreaterThan(100);
  });

  it('demande avant de perdre un champ modifié', async () => {
    const { calls, send } = await startProgram('rondepi');
    send(mouse(0, 100, 100));
    send(mouse(2, 200, 100));
    const [question] = send({ kind: 'close' });
    expect(question).toMatchObject({ name: 'message' });
    const view = show(calls());
    expect(view.dialogs[0]).toMatchObject({ type: 'message', buttons: 'yesNoCancel' });
    // « Non » : il s'en va.
    expect(send({ kind: 'answer', id: view.dialogs[0].id, b: 3 })).toEqual([{ name: 'quit' }]);
  });
});

describe('ce que montre la fenêtre', () => {
  const radio = (id: number): Call => ({ name: 'control', id, kind: 'radio', box: [0, 0, 1, 1], text: '' });

  it('ne garde qu’un bouton d’option par groupe', () => {
    let view = show([radio(1), radio(2), { name: 'control', id: 3, kind: 'label', box: [0, 0, 1, 1], text: '' }, radio(4)]);
    view = withValue(withValue(withValue(view, 1, 1), 4, 1), 2, 1);
    expect(view.controls.map(({ value }) => value)).toEqual([0, 1, 0, 1]);
  });

  it('lit les filtres d’une boîte de fichiers', () => {
    expect(parseFilters('Images (*.bmp;*.png)|bmp;png|Tout|*')).toEqual([{ label: 'Images (*.bmp;*.png)', extensions: ['bmp', 'png'] }, { label: 'Tout' }]);
  });
});
