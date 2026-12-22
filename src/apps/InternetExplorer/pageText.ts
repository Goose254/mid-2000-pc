/** Ce qu'on fait d'une page affichée : l'imprimer, y chercher un mot. */
import { findNext, SearchOptions } from '@/apps/Notepad/textSearch';
import { textOf } from '@/apps/WordPad/page';

/** Page prête à imprimer : ses styles n'en sortent pas, et le papier reste blanc. */
export const printableHtml = (page: HTMLElement): string => {
  const copy = page.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('style').forEach((style) => {
    style.textContent = `@scope (.page-body) { ${(style.textContent ?? '').replace(/\.page-body(?![\w-])/g, ':scope')} }`;
  });
  // En tête, pour que les styles de la page passent après.
  const defaults = document.createElement('style');
  defaults.textContent = "@scope (.page-body) { :where(:scope) { font: 16px 'Times New Roman', Times, serif; } a { color: #00f; } img { max-width: 100%; } }";
  copy.prepend(defaults);
  Object.assign(copy.style, { background: 'none', minHeight: '0', whiteSpace: 'normal' });
  return copy.outerHTML;
};

/** Sélectionne la prochaine occurrence, après la précédente ; `null` s'il n'y en a plus. */
export const findInPage = (page: HTMLElement, options: SearchOptions, last: Range | null): Range | null => {
  const content = textOf(page);
  const [start, end] = last && page.contains(last.startContainer) ? content.offsetsOf(last) : options.direction === 'down' ? [0, 0] : [content.text.length, content.text.length];
  const index = findNext(content.text, options, start, end);
  if (index === -1) return null;
  const range = content.rangeOf(index, index + options.query.length);
  window.getSelection()?.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
  range.startContainer.parentElement?.scrollIntoView({ block: 'nearest' });
  return range;
};
