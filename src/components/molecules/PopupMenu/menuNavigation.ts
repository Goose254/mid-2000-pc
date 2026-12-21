/**
 * Navigation dans les menus. L'entrée surlignée est celle qui a le focus, que
 * ce soit la souris ou le clavier qui l'ait désignée : un seul état, et les
 * sous-menus s'affichent en CSS avec `:focus-within`.
 */

const itemOf = (element: Element | null): HTMLElement | null =>
  element?.closest<HTMLElement>('[role="menuitem"]') ?? null;

const menuOf = (element: Element | null): HTMLElement | null =>
  element?.closest<HTMLElement>('[role="menu"]') ?? null;

/** Entrées d'un menu, sans celles de ses sous-menus. */
export const getMenuItems = (menu: HTMLElement): HTMLElement[] =>
  [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')].filter((item) => menuOf(item) === menu);

export const getSubmenu = (item: HTMLElement): HTMLElement | null =>
  item.querySelector<HTMLElement>(':scope > [role="menu"]');

/** Décale un sous-menu qui sortirait de l'écran (à gauche de l'entrée, ou vers le haut). */
export const keepSubmenuOnScreen = (item: HTMLElement): void => {
  const submenu = getSubmenu(item);
  if (!submenu) return;

  submenu.style.translate = '';
  const rect = submenu.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();

  let dx = 0;
  if (rect.right > window.innerWidth) {
    const onTheLeft = itemRect.left - rect.width + 4;
    dx = (onTheLeft >= 0 ? onTheLeft : Math.max(0, window.innerWidth - rect.width)) - rect.left;
  }
  const dy = Math.max(0, Math.min(rect.top, window.innerHeight - rect.height)) - rect.top;
  submenu.style.translate = `${dx}px ${dy}px`;
};

export interface MenuKeyboardOptions {
  close: () => void;
  /** ← et → en dehors d'un sous-menu : menu voisin dans une barre de menus. */
  onSideways?: (direction: 1 | -1) => void;
}

/** Traite une touche pour le menu `root`. Retourne `false` si elle ne le concerne pas. */
export const handleMenuKey = (
  event: KeyboardEvent,
  root: HTMLElement,
  { close, onSideways }: MenuKeyboardOptions
): boolean => {
  const focused = root.contains(document.activeElement) ? document.activeElement : null;
  const current = itemOf(focused);
  const menu = menuOf(focused) ?? menuOf(root) ?? root;
  const items = getMenuItems(menu);
  const index = current ? items.indexOf(current) : -1;
  const parentItem = menu === root || !root.contains(menu.parentElement) ? null : itemOf(menu.parentElement);

  const focusAt = (position: number) => items[(position + items.length) % items.length]?.focus();
  const openSubmenu = (): boolean => {
    const submenu = current && getSubmenu(current);
    if (!submenu) return false;
    getMenuItems(submenu)[0]?.focus();
    return true;
  };

  switch (event.key) {
    case 'ArrowDown':
      focusAt(index + 1);
      return true;
    case 'ArrowUp':
      focusAt(index === -1 ? items.length - 1 : index - 1);
      return true;
    case 'Home':
      focusAt(0);
      return true;
    case 'End':
      focusAt(items.length - 1);
      return true;
    case 'ArrowRight':
      if (!openSubmenu()) onSideways?.(1);
      return true;
    case 'ArrowLeft':
      if (parentItem) parentItem.focus();
      else onSideways?.(-1);
      return true;
    case 'Enter':
    case ' ':
      if (!openSubmenu()) current?.click();
      return true;
    case 'Escape':
      if (parentItem) parentItem.focus();
      else close();
      return true;
    case 'Tab':
      return true;
  }

  // Première lettre d'une entrée : la choisit, ou passe à la suivante s'il y en
  // a plusieurs.
  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const letter = event.key.toLocaleLowerCase();
    const matches = items.filter((item) => item.textContent?.trim().toLocaleLowerCase().startsWith(letter));
    const next = matches.find((item) => items.indexOf(item) > index) ?? matches[0];
    next?.focus();
    if (matches.length === 1 && !getSubmenu(matches[0])) matches[0].click();
    return true;
  }
  return false;
};
