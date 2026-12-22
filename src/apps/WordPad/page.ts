/** Entre le document et la page modifiable du navigateur. */
import { Alignment, appendText, DEFAULT_STYLE, Indent, layoutOf, NO_INDENT, Paragraph, TextRun, TextStyle } from './richText';

const POINTS_PER_PIXEL = 72 / 96;

const runElement = ({ text, font, size, color, bold, italic, underline }: TextRun): HTMLElement => {
  const span = document.createElement('span');
  Object.assign(span.style, {
    fontFamily: `"${font}"`,
    fontSize: `${size}pt`,
    color,
    fontWeight: bold ? 'bold' : 'normal',
    fontStyle: italic ? 'italic' : 'normal',
  });
  text.split('\n').forEach((line, index) => {
    if (index > 0) span.append(document.createElement('br'));
    span.append(line);
  });
  if (!underline) return span;
  const wrapper = document.createElement('u');
  wrapper.append(span);
  return wrapper;
};

/** Pose retraits et taquets sur un bloc. Le navigateur ne connaît qu'un pas de tabulation : celui du premier taquet. */
export const setLayout = (block: HTMLElement, indent: Indent, tabs: number[]): void => {
  const points = (value: number) => (value ? `${value}pt` : '');
  block.style.paddingLeft = points(indent.left);
  block.style.paddingRight = points(indent.right);
  block.style.textIndent = points(indent.first);
  block.style.tabSize = points(tabs[0] ?? 0);
  if (tabs.length > 0) block.dataset.tabs = tabs.join(' ');
  else delete block.dataset.tabs;
};

export const layoutOfBlock = (block: HTMLElement): { indent: Indent; tabs: number[] } => {
  const points = (value: string) => (value.endsWith('pt') ? parseFloat(value) : 0);
  return {
    indent: { left: points(block.style.paddingLeft), right: points(block.style.paddingRight), first: points(block.style.textIndent) },
    tabs: block.dataset.tabs?.split(' ').map(Number) ?? [],
  };
};

/** Construit la page : un `<p>` par paragraphe, une liste par suite de puces. */
export const showDocument = (root: HTMLElement, paragraphs: Paragraph[]): void => {
  root.replaceChildren();
  let list: HTMLElement | null = null;
  paragraphs.forEach(({ align, bullet, indent = NO_INDENT, tabs = [], runs }) => {
    const block = document.createElement(bullet ? 'li' : 'p');
    if (align !== 'left') block.style.textAlign = align;
    setLayout(block, indent, tabs);
    block.append(...runs.map(runElement));
    if (runs.length === 0) block.append(document.createElement('br'));
    if (!bullet) {
      list = null;
      root.append(block);
      return;
    }
    if (!list) {
      list = document.createElement('ul');
      root.append(list);
    }
    list.append(block);
  });
};

const toHexColor = (color: string): string => {
  const channels = color.match(/\d+/g)?.slice(0, 3) ?? ['0', '0', '0'];
  return `#${channels.map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`;
};

export const styleOf = (element: Element, root: HTMLElement): TextStyle => {
  const computed = getComputedStyle(element);
  let underline = false;
  for (let parent: Element | null = element; parent && parent !== root; parent = parent.parentElement) {
    if (getComputedStyle(parent).textDecorationLine.includes('underline')) underline = true;
  }
  return {
    font: computed.fontFamily.split(',')[0].replace(/["']/g, '').trim() || DEFAULT_STYLE.font,
    size: Math.round(parseFloat(computed.fontSize) * POINTS_PER_PIXEL * 2) / 2,
    color: toHexColor(computed.color),
    bold: Number(computed.fontWeight) >= 600,
    italic: computed.fontStyle === 'italic',
    underline,
  };
};

const alignmentOf = (element: Element): Alignment => {
  const { textAlign } = getComputedStyle(element);
  return textAlign === 'center' || textAlign === 'right' ? textAlign : 'left';
};

export const BLOCKS = 'p, div, li, h1, h2, h3, h4, h5, h6, blockquote, pre, tr';

/** Relit la page, même enrichie par un collage. */
export const readDocument = (root: HTMLElement): Paragraph[] => {
  const paragraphs: Paragraph[] = [];
  let current: { block: Element; paragraph: Paragraph } | null = null;

  const paragraphFor = (node: Node): Paragraph => {
    const block = (node instanceof Element && node.matches(BLOCKS) ? node : node.parentElement?.closest(BLOCKS)) ?? root;
    const owner = root.contains(block) ? block : root;
    if (current?.block !== owner) {
      const { indent, tabs } = layoutOfBlock(owner as HTMLElement);
      current = {
        block: owner,
        paragraph: { align: alignmentOf(owner), bullet: owner.closest('li') !== null, ...layoutOf(indent, tabs), runs: [] },
      };
      paragraphs.push(current.paragraph);
    }
    return current.paragraph;
  };

  const walk = (node: Node): void => {
    if (node instanceof Text) {
      const text = node.data.replace(/[\r\n]+/g, ' ');
      if (text.trim() === '' && node.parentElement?.matches('ul, ol, table, tbody, tr')) return;
      appendText(paragraphFor(node), text, styleOf(node.parentElement ?? root, root));
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.matches('br')) {
      const paragraph = paragraphFor(node);
      // Le dernier saut d'un bloc ne fait que lui donner sa hauteur.
      if (node.nextSibling) appendText(paragraph, '\n', styleOf(node.parentElement ?? root, root));
      return;
    }
    if (node.matches(BLOCKS)) paragraphFor(node);
    node.childNodes.forEach(walk);
    if (node.matches(BLOCKS)) current = null;
  };
  root.childNodes.forEach(walk);
  return paragraphs;
};

/** Texte de la page et position de chaque nœud, pour y chercher. */
export interface PageText {
  text: string;
  rangeOf: (start: number, end: number) => Range;
  offsetsOf: (range: Range) => [number, number];
}

export const textOf = (root: HTMLElement): PageText => {
  const nodes: { node: Text; start: number }[] = [];
  let text = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let block: Element | null = null;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const owner = node.parentElement?.closest(BLOCKS) ?? root;
    if (block && owner !== block) text += '\n';
    block = owner;
    nodes.push({ node, start: text.length });
    text += node.data;
  }
  const place = (offset: number): [Text, number] => {
    const { node, start } = [...nodes].reverse().find((entry) => entry.start <= offset) ?? nodes[0];
    return [node, Math.min(offset - start, node.length)];
  };
  const offsetOf = (container: Node, offset: number): number => {
    const known = nodes.find(({ node }) => node === container);
    if (known) return known.start + offset;
    const limit = document.createRange();
    limit.setStart(container, offset);
    return nodes.find(({ node }) => limit.comparePoint(node, 0) >= 0)?.start ?? text.length;
  };
  return {
    text,
    offsetsOf: (range) => [offsetOf(range.startContainer, range.startOffset), offsetOf(range.endContainer, range.endOffset)],
    rangeOf: (start, end) => {
      const range = document.createRange();
      range.setStart(...place(start));
      range.setEnd(...place(end));
      return range;
    },
  };
};
