import { Alignment, align } from './alignment';
import './pixelText.css';

/*
 * Textes nets partout.
 *
 * Les polices de Windows XP sont dessinées au pixel près. Un texte centré, ou
 * rangé dans une colonne en pourcentage, commence souvent entre deux pixels : le
 * navigateur étale alors chaque trait sur deux colonnes grises. Windows, lui, ne
 * place jamais rien à cheval. Ici, chaque texte de ces polices est mesuré dès
 * qu'il apparaît ou bouge, puis décalé d'une fraction de pixel. Les composants
 * n'ont rien à faire.
 */

const WINDOW = '[data-window-id]';
const SCROLLBAR = 'xp-scrollbar';
/** Glisser une fenêtre change son style sans cesse : inutile de tout remesurer à chaque image. */
const STYLE_DELAY = 100;

/** Décalages en place. */
const applied = new WeakMap<Element, Alignment>();

const isPixelFont = (family: string): boolean => /^["']?XP /.test(family);

/** Bord gauche de chaque ligne des textes posés directement dans l'élément. */
const linesOf = (element: Element): number[] => {
  const lines: { top: number; left: number }[] = [];
  const range = document.createRange();
  for (const node of element.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.nodeValue?.trim()) continue;
    range.selectNodeContents(node);
    for (const { top, left, width } of range.getClientRects()) {
      if (width > 0 && lines.at(-1)?.top !== top) lines.push({ top, left });
    }
  }
  return lines.map(({ left }) => left);
};

const isField = (element: Element): boolean =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement;

const hasOwnText = (element: Element): boolean =>
  [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && Boolean(node.nodeValue?.trim()));

type Change = [element: HTMLElement, alignment: Alignment, mode: 'left' | 'translate'];

/**
 * Mesure un arbre sans rien écrire, pour ne calculer la mise en page qu'une fois.
 *
 * @param before décalage que les parents appliquent au moment de la mesure
 * @param after décalage qu'ils appliqueront ensuite
 */
const measure = (element: Element, before: number, after: number, isRoot: boolean, changes: Change[]): void => {
  if (!(element instanceof HTMLElement) || element.localName === SCROLLBAR) return;
  if (!isRoot && element.matches(WINDOW)) return;

  const old = applied.get(element) ?? { shift: 0, indent: 0 };
  let next = old;
  if (isField(element) || hasOwnText(element)) {
    const style = getComputedStyle(element);
    const lines = isField(element) ? [element.getBoundingClientRect().left] : linesOf(element);
    const isFree = old.shift !== 0 || style.position === 'static' || style.translate === 'none';
    if (lines.length > 0 && isFree) {
      const isCentered = !isField(element) && style.textAlign.endsWith('center');
      const natural = lines.map((left, index) => left - before - old.shift - (index === 0 ? old.indent / 2 : 0) + after);
      next = isPixelFont(style.fontFamily) ? align(natural, isCentered, window.devicePixelRatio) : { shift: 0, indent: 0 };
      // Un retrait se transmettrait aux éléments contenus.
      if (element.childElementCount > 0) next = { ...next, indent: 0 };
      if (Math.abs(next.shift - old.shift) > 0.01 || Math.abs(next.indent - old.indent) > 0.01) {
        const isStatic = element.dataset.pixelText ? element.dataset.pixelText === 'left' : style.position === 'static';
        changes.push([element, next, isStatic ? 'left' : 'translate']);
      } else next = old;
    }
  }
  for (const child of element.children) measure(child, before + old.shift, after + next.shift, false, changes);
};

const apply = ([element, alignment, mode]: Change): void => {
  const { shift, indent } = alignment;
  applied.set(element, alignment);
  if (shift === 0) {
    delete element.dataset.pixelText;
    element.style.removeProperty('--pixel-shift');
  } else {
    element.dataset.pixelText = mode;
    element.style.setProperty('--pixel-shift', `${shift}px`);
  }
  element.toggleAttribute('data-pixel-indent', indent !== 0);
  if (indent === 0) element.style.removeProperty('--pixel-indent');
  else element.style.setProperty('--pixel-indent', `${indent}px`);
};

/** Surveille la page et garde chaque texte sur la grille de l'écran. */
export const installPixelText = (): void => {
  const pending = new Set<Element>();
  let frame = 0;
  let timer = 0;

  const run = (): void => {
    frame = 0;
    const changes: Change[] = [];
    for (const root of pending) if (root.isConnected) measure(root, 0, 0, true, changes);
    pending.clear();
    changes.forEach(apply);
    // Nos propres écritures ne sont pas des changements.
    observer.takeRecords();
  };
  const schedule = (): void => {
    frame ||= requestAnimationFrame(run);
  };
  /** Une fenêtre se mesure seule ; le reste (bureau, barre des tâches, menus), d'un bloc. */
  const add = (node: Node): void => {
    const element = node instanceof Element ? node : node.parentElement;
    if (element) pending.add(element.closest(WINDOW) ?? document.body);
  };

  const observer = new MutationObserver((records) => {
    let isUrgent = false;
    let isOurs = true;
    for (const { type, target, addedNodes } of records) {
      const element = target instanceof Element ? target : target.parentElement;
      if (element?.closest(SCROLLBAR)) continue;
      isOurs = false;
      add(target);
      for (const node of addedNodes) if (node instanceof Element) node.querySelectorAll(WINDOW).forEach(add);
      for (const node of addedNodes) if (node instanceof Element && node.matches(WINDOW)) add(node);
      if (type !== 'attributes') isUrgent = true;
    }
    if (isOurs) return;
    if (isUrgent) schedule();
    else
      timer ||= window.setTimeout(() => {
        timer = 0;
        schedule();
      }, STYLE_DELAY);
  });

  const addAll = (): void => {
    pending.add(document.body);
    document.querySelectorAll(WINDOW).forEach(add);
    schedule();
  };

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'data-clear-type'],
  });
  window.addEventListener('resize', addAll);
  document.fonts?.addEventListener('loadingdone', addAll);
  // Une transition finie ou une image chargée déplacent le texte sans rien changer dans la page.
  const onSettled = ({ target }: Event): void => {
    if (!(target instanceof Element)) return;
    add(target);
    schedule();
  };
  document.addEventListener('transitionend', onSettled);
  document.addEventListener('load', onSettled, true);
  addAll();
};
