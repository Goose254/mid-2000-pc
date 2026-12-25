import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Pose une oreille devant chaque contexte audio, et compte ceux qui naissent. */
const listen = (page: Page) =>
  page.addInitScript(() => {
    const ears: AnalyserNode[] = [];
    const contexts: AudioContext[] = [];
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        contexts.push(this);
      }
    };
    const connect = AudioNode.prototype.connect as (this: AudioNode, ...args: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      const [target] = args;
      if (target instanceof AudioDestinationNode && target.context instanceof Original) {
        const ear = target.context.createAnalyser();
        ear.fftSize = 32768;
        connect.call(this, ear);
        ears.push(ear);
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
    // Un mouvement de la tête du disque dure un vingtième de seconde ; rien d'autre n'est aussi court.
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && Math.abs(this.buffer.duration - 0.05) < 0.001) (window as unknown as Ears).moves += 1;
      start.apply(this, args);
    };
    Object.assign(window, { ears, contexts, moves: 0 });
    // Playwright compte chacune de ses questions à la page pour un geste ; seuls les vrais comptent ici.
    let hasBeenActive = false;
    ['pointerdown', 'keydown'].forEach((type) => window.addEventListener(type, ({ isTrusted }) => (hasBeenActive ||= isTrusted), true));
    Object.defineProperty(navigator, 'userActivation', { get: () => ({ hasBeenActive }) });
  });

interface Ears {
  ears: AnalyserNode[];
  contexts: AudioContext[];
  moves: number;
}

/** Niveau efficace des trois derniers quarts de seconde, tous sons confondus. */
const loudness = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as Ears).ears.reduce((sum, ear) => {
      const samples = new Float32Array(ear.fftSize);
      ear.getFloatTimeDomainData(samples);
      return sum + Math.sqrt(samples.reduce((total, sample) => total + sample * sample, 0) / samples.length);
    }, 0)
  );
const contextCount = (page: Page) => page.evaluate(() => (window as unknown as Ears).contexts.length);

const headMoves = (page: Page) => page.evaluate(() => (window as unknown as Ears).moves);

const hide = (page: Page, isHidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, isHidden);

const HEARD = 0.0005;
const SILENCE = 0.00002;

test.beforeEach(({ page }) => listen(page));

test('le ventilateur attend un geste, suit la page et s’arrête avec le courant', async ({ page }) => {
  const complaints: string[] = [];
  page.on('console', (message) => ['error', 'warning'].includes(message.type()) && complaints.push(message.text()));
  page.on('pageerror', (error) => complaints.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
  await page.waitForTimeout(600);
  expect(await contextCount(page)).toBe(0);

  // Le geste le plus anodin : ouvrir la façade.
  await page.getByRole('button', { name: 'Façade du PC' }).click();
  await expect.poll(() => loudness(page)).toBeGreaterThan(HEARD);

  await hide(page, true);
  await expect.poll(() => loudness(page)).toBeLessThan(SILENCE);
  await hide(page, false);
  await expect.poll(() => loudness(page)).toBeGreaterThan(HEARD);

  await page.getByRole('button', { name: 'Arrêt', exact: true }).click();
  await expect.poll(() => loudness(page), { timeout: 15_000 }).toBeLessThan(SILENCE);
  await page.getByRole('button', { name: "Rallumer l'ordinateur" }).click();
  await expect.poll(() => loudness(page)).toBeGreaterThan(HEARD);
  expect(complaints).toEqual([]);
});

test('le réglage coupe les bruits de l’ordinateur, pas le volume de Windows', async ({ xp, page }) => {
  await expect.poll(() => loudness(page)).toBeGreaterThan(HEARD);
  await xp.run('mmsys.cpl');
  const sheet = xp.window('Sons et périphériques audio');
  await sheet.getByText('Muet', { exact: true }).click();
  await sheet.getByRole('button', { name: 'Appliquer' }).click();
  await page.waitForTimeout(900);
  expect(await loudness(page)).toBeGreaterThan(HEARD);

  await sheet.getByText('Entendre le ventilateur, les disques et les lecteurs').click();
  await expect(sheet.getByRole('slider', { name: 'Niveau des bruits' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Appliquer' }).click();
  await expect.poll(() => loudness(page)).toBeLessThan(SILENCE);

  await sheet.getByText('Entendre le ventilateur, les disques et les lecteurs').click();
  await sheet.getByRole('slider', { name: 'Niveau des bruits' }).fill('100');
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect.poll(() => loudness(page)).toBeGreaterThan(HEARD * 2);
  const saved = await page.evaluate(() => localStorage.getItem('mid-2000-pc-machine-noise-v1'));
  expect(JSON.parse(saved!)).toEqual({ isOn: true, level: 1 });
});

test('le disque gratte pendant qu’on s’en sert, et se tait ensuite', async ({ xp, page }) => {
  /** Mouvements pendant une seconde et demie. */
  const during = async () => {
    const before = await headMoves(page);
    await page.waitForTimeout(1500);
    return (await headMoves(page)) - before;
  };
  // Le Bureau finit de se charger ; il reste au plus un petit grattement de Windows de temps en temps.
  await expect.poll(during, { timeout: 15_000 }).toBeLessThan(3);

  await xp.run('dfrg.msc');
  const defragmenter = xp.window('Défragmenteur de disque');
  await expect(defragmenter).toBeVisible();
  await defragmenter.getByRole('button', { name: 'Défragmenter', exact: true }).click();
  expect(await during()).toBeGreaterThan(20);
  await defragmenter.getByRole('button', { name: 'Arrêter' }).click();
  await expect.poll(during, { timeout: 12_000 }).toBeLessThan(3);
});

test('le téléphone crépite avant certains messages, sans les retarder', async ({ xp, page }) => {
  await xp.run('msmsgs');
  const messenger = xp.window('Windows Messenger');
  await messenger.getByRole('button', { name: /connect/ }).click();
  await messenger.locator('button[title*="@"]').first().dblclick();
  const isHeard = () => page.evaluate(() => 'telephone-pres-des-enceintes' in JSON.parse(localStorage.getItem('mid-2000-pc-tried-v1')!).tried);
  // Au plus tard, le quatrième message.
  for (let count = 1; count <= 4; count += 1) {
    const sent = `coucou numéro ${count}`;
    await page.getByLabel('Votre message').fill(sent);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('log')).toContainText(sent);
    const before = (await page.getByRole('log').innerText()).length;
    // Lecture et frappe : jamais plus de huit secondes, parasites ou pas.
    await page.clock.runFor(8000);
    expect((await page.getByRole('log').innerText()).length).toBeGreaterThan(before);
  }
  await expect.poll(isHeard).toBe(true);
});
