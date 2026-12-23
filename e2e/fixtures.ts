import { expect, test as base, type Locator, type Page } from '@playwright/test';

/** Gestes courants sur le bureau simulé. */
export class XpDesktop {
  constructor(readonly page: Page) {}

  /** Démarre l'ordinateur et ouvre la session, en accélérant l'horloge. */
  async boot(): Promise<void> {
    const { page } = this;
    await page.clock.install();
    await page.goto('/');
    // L'application se charge une fois le disque ouvert.
    await expect(page.getByRole('img', { name: 'BIOS' })).toBeVisible();
    const account = page.locator('[class*=accountTile]').first();
    for (let second = 0; second < 60 && !(await account.isVisible()); second += 1) {
      await page.clock.runFor(1000);
    }
    await this.logon();
    await page.clock.resume();
  }

  async logon(): Promise<void> {
    await this.page.locator('[class*=accountTile]').first().click();
    await this.page.clock.runFor(3500);
    await expect(this.taskbar).toBeVisible();
  }

  get taskbar(): Locator {
    return this.page.locator('[class*=_taskbar_]');
  }

  get startButton(): Locator {
    return this.page.locator('button[class*=startButton]');
  }

  icon(label: string): Locator {
    return this.page.locator('[data-icon-id]').filter({ hasText: label });
  }

  /** Toutes les fenêtres, réduites comprises. */
  get windows(): Locator {
    return this.page.locator('div[data-window-id]:not([data-taskbar-button])');
  }

  window(title: string): Locator {
    return this.windows.filter({ has: this.page.locator('[class*=titleBarTitleLabel]', { hasText: title }) });
  }

  titleBar(window: Locator): Locator {
    // Un aperçu dans la fenêtre peut avoir la sienne.
    return window.locator('[class*=titleBarContainer]').first();
  }

  taskbarButton(title: string): Locator {
    return this.page.locator('[data-taskbar-button]').filter({ hasText: title });
  }

  async openIcon(label: string): Promise<void> {
    await this.icon(label).dblclick();
  }

  /** Lance une commande depuis « Exécuter ». */
  async run(command: string): Promise<void> {
    await this.startButton.click();
    await this.menuItem('Exécuter...').click();
    const dialog = this.window('Exécuter');
    await dialog.getByRole('textbox').fill(command);
    await this.page.keyboard.press('Enter');
  }

  /** Menu Démarrer > Fermer la session, puis la confirmation. */
  async logOff(): Promise<void> {
    await this.startButton.click();
    await this.page.getByRole('button', { name: 'Fermer la session' }).click();
    await this.dialog('Fermer la session Windows').getByRole('button', { name: 'Fermer la session' }).click();
  }

  /** Boutons de la barre de titre, de gauche à droite. */
  async minimize(window: Locator): Promise<void> {
    await this.titleBar(window).locator('button').first().click();
    await expect(window).toBeHidden();
  }

  async close(window: Locator): Promise<void> {
    await this.titleBar(window).locator('button').last().click();
  }

  /** Entrée d'un menu ouvert : les menus sont rendus à côté des fenêtres. */
  menuItem(label: string): Locator {
    return this.page.locator(`[data-popup] [role=menuitem]:visible:has(> [class*=_label_]:text-is("${label}"))`);
  }

  /** Ouvre un menu de la barre de menus puis clique une entrée. */
  async menu(window: Locator, menu: string, entry: string): Promise<void> {
    await window.locator('[data-menu-button]').filter({ hasText: menu }).first().click();
    await this.menuItem(entry).click();
  }

  /** Boîte de dialogue ouverte. */
  dialog(title?: string): Locator {
    return this.page.getByRole('dialog', title === undefined ? {} : { name: title, exact: true });
  }

  async dragTitleBar(window: Locator, dx: number, dy: number, button: 'left' | 'right' = 'left'): Promise<void> {
    const box = (await this.titleBar(window).boundingBox())!;
    const { mouse } = this.page;
    await mouse.move(box.x + 60, box.y + 15);
    await mouse.down({ button });
    await mouse.move(box.x + 60 + dx, box.y + 15 + dy, { steps: 6 });
    await mouse.up({ button });
  }
}

/** `test` avec un bureau déjà démarré, et l'échec automatique sur toute erreur de page. */
export const test = base.extend<{ xp: XpDesktop }>({
  xp: async ({ page }, provide) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const xp = new XpDesktop(page);
    await xp.boot();
    await provide(xp);
    expect(errors, 'erreurs JavaScript de la page').toEqual([]);
  },
});

export { expect };

/** Le disque virtuel tel qu'enregistré, en texte. */
export const readDisk = (page: Page): Promise<string> =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const opening = indexedDB.open('mid-2000-pc', 1);
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const reading = opening.result.transaction('disk').objectStore('disk').get('disk');
          reading.onsuccess = () => {
            opening.result.close();
            resolve(JSON.stringify(reading.result ?? null));
          };
        };
      })
  );
