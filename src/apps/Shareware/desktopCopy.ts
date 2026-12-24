/** Copie figée du Bureau, pour le casser, le plier ou le faire tourner sans déranger le vrai. */

/** Ce que la copie n'emporte pas : les programmes qui la demandent, et la languette de l'essai. */
export const NOT_COPIED = 'data-not-copied';
/** Attributs qui n'ont de sens que sur l'original. */
const ORIGINAL_ONLY = ['id', 'data-window-id', 'data-dialog-parent', 'data-taskbar', 'data-icon-id', 'autofocus', 'autoplay'];

type Moving = [HTMLCanvasElement | HTMLVideoElement, HTMLCanvasElement];

export interface DesktopCopy {
  copy: HTMLElement;
  /** Copie de chaque fenêtre à l'écran, de la plus basse à la plus haute, avec ses boîtes de dialogue. */
  windows: { id: string; element: HTMLElement }[];
  /** Remet les défilements, une fois la copie dans la page. */
  settle: () => void;
  /** Redessine ce qui bouge : jeux, vidéos, aquarium. */
  refresh: () => void;
}

const redraw = ([original, twin]: Moving): void => {
  try {
    const context = twin.getContext('2d');
    context?.clearRect(0, 0, twin.width, twin.height);
    context?.drawImage(original, 0, 0, twin.width, twin.height);
  } catch {
    // Une toile qu'on ne peut pas relire reste vide.
  }
};

/** Copie le Bureau avec ce que `cloneNode` oublie : saisies, dessins et défilements. `isKept` : ce qui en vaut la peine. */
export const copyDesktop = (desktop: HTMLElement, isKept: (element: Element) => boolean = () => true): DesktopCopy => {
  const copy = desktop.cloneNode(false) as HTMLElement;
  copy.removeAttribute('data-desktop');
  // Les boîtes de dialogue vivent à côté du Bureau.
  const kept = ([...desktop.children, ...document.querySelectorAll('#root > [data-dialog-parent]')] as HTMLElement[]).filter(
    (child) => !child.hasAttribute(NOT_COPIED) && child.style.display !== 'none' && isKept(child)
  );
  copy.append(...kept.map((child) => child.cloneNode(true)));
  const originals = kept.flatMap((child) => [child, ...child.querySelectorAll('*')]);
  const copies = [...copy.querySelectorAll<HTMLElement>('*')];
  const scrolls: [Element, HTMLElement][] = [];
  const moving: Moving[] = [];
  const windows: DesktopCopy['windows'] = [];
  originals.forEach((original, index) => {
    const twin = copies[index];
    if (original.scrollTop || original.scrollLeft) scrolls.push([original, twin]);
    if (original instanceof HTMLCanvasElement && original.width && original.height) moving.push([original, twin as HTMLCanvasElement]);
    else if (original instanceof HTMLVideoElement && original.videoWidth) {
      const picture = document.createElement('canvas');
      Object.assign(picture, { width: original.videoWidth, height: original.videoHeight, className: original.className });
      picture.style.cssText = `${original.style.cssText};width:${original.clientWidth}px;height:${original.clientHeight}px;object-fit:contain`;
      twin.replaceWith(picture);
      moving.push([original, picture]);
    } else if (original instanceof HTMLInputElement) {
      // Deux boutons d'option du même nom se décochent l'un l'autre.
      twin.removeAttribute('name');
      if (original.type !== 'file') (twin as HTMLInputElement).value = original.value;
      (twin as HTMLInputElement).checked = original.checked;
    } else if (original instanceof HTMLTextAreaElement || original instanceof HTMLSelectElement) (twin as HTMLTextAreaElement).value = original.value;
    const id = twin.dataset.dialogParent ?? twin.dataset.windowId;
    if (id && twin.parentElement === copy) windows.push({ id, element: twin });
    ORIGINAL_ONLY.forEach((name) => twin.removeAttribute(name));
  });
  copy.querySelectorAll('iframe, audio, video').forEach((element) => element.remove());
  const refresh = () => moving.forEach(redraw);
  refresh();
  return {
    copy,
    windows: windows.sort((one, other) => Number(one.element.style.zIndex) - Number(other.element.style.zIndex)),
    settle: () =>
      scrolls.forEach(([original, twin]) => {
        twin.scrollTop = original.scrollTop;
        twin.scrollLeft = original.scrollLeft;
      }),
    refresh,
  };
};
