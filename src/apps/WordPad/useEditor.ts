import { RefObject, useEffect, useRef, useState } from 'react';

import { tried } from '@/common/tips/triedStore';
import { BLOCKS, layoutOfBlock, setLayout, styleOf } from './page';
import { Alignment, DEFAULT_STYLE, Indent, NO_INDENT, TextStyle } from './richText';

export interface Format extends TextStyle {
  align: Alignment;
  bullet: boolean;
  indent: Indent;
  tabs: number[];
}

/** Surlignage de la sélection quand le focus est ailleurs (liste des polices, « Rechercher »). */
const HIGHLIGHT = 'wordpad-selection';

const highlight = (range: Range | null): void => {
  if (typeof Highlight === 'undefined') return;
  if (range) CSS.highlights.set(HIGHLIGHT, new Highlight(range));
  else CSS.highlights.delete(HIGHLIGHT);
};

const PARAGRAPH_COMMANDS = ['justifyLeft', 'justifyCenter', 'justifyRight', 'insertUnorderedList'];

const isOn = (command: string): boolean => document.queryCommandState(command);

const paragraphFormat = (): Pick<Format, 'align' | 'bullet'> => {
  let align: Alignment = 'left';
  if (isOn('justifyCenter')) align = 'center';
  else if (isOn('justifyRight')) align = 'right';
  return { align, bullet: isOn('insertUnorderedList') };
};

export interface Editor {
  format: Format;
  hasSelection: boolean;
  /** Dernière sélection dans la page, même si le focus l'a quittée. */
  range: Range | null;
  focus: () => void;
  select: (range: Range) => void;
  /** Commande d'édition du navigateur, qui sait l'annuler. */
  run: (command: string, value?: string) => void;
  setSize: (size: number) => void;
  /** Retraits et taquets des paragraphes touchés par la sélection. */
  setParagraph: (layout: Partial<Pick<Format, 'indent' | 'tabs'>>) => void;
}

/** Mise en forme de la page modifiable, appliquée à sa sélection. */
export const useEditor = (pageRef: RefObject<HTMLElement>): Editor => {
  const [format, setFormat] = useState<Format>({ ...DEFAULT_STYLE, align: 'left', bullet: false, indent: NO_INDENT, tabs: [] });
  const [hasSelection, setHasSelection] = useState(false);
  const rangeRef = useRef<Range | null>(null);
  const sizeRef = useRef(DEFAULT_STYLE.size);

  const readFormat = () => {
    const page = pageRef.current;
    const range = rangeRef.current;
    if (!page || !range) return;
    const node = range.startContainer;
    // En bout de texte, la sélection commence au nœud suivant.
    const element = node instanceof Element ? node.childNodes[range.startOffset]?.parentElement ?? node : node.parentElement;
    if (!element || !page.contains(element)) return;
    setFormat({
      ...styleOf(element, page),
      bold: isOn('bold'),
      italic: isOn('italic'),
      underline: isOn('underline'),
      ...paragraphFormat(),
      ...layoutOfBlock((element.closest(BLOCKS) ?? page) as HTMLElement),
    });
  };

  useEffect(() => {
    const handleSelection = () => {
      const selection = document.getSelection();
      const page = pageRef.current;
      if (!page || !selection?.rangeCount || !page.contains(selection.anchorNode)) return;
      rangeRef.current = selection.getRangeAt(0).cloneRange();
      setHasSelection(!selection.isCollapsed);
      highlight(null);
      readFormat();
    };
    document.addEventListener('selectionchange', handleSelection);
    return () => {
      document.removeEventListener('selectionchange', handleSelection);
      highlight(null);
    };
    // Les fonctions ne lisent que des références.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = (range: Range) => {
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    rangeRef.current = range.cloneRange();
    setHasSelection(!range.collapsed);
  };

  const focus = () => {
    const page = pageRef.current;
    if (!page) return;
    const range = rangeRef.current;
    if (page.contains(document.activeElement)) return;
    page.focus({ preventScroll: true });
    if (range && page.contains(range.startContainer)) select(range);
  };

  /** Le navigateur ne connaît que sept tailles : la septième marque ce qui prend la vraie. */
  const resolveSizes = () => {
    pageRef.current?.querySelectorAll<HTMLElement>('font[size="7"]').forEach((element) => {
      element.removeAttribute('size');
      element.style.fontSize = `${sizeRef.current}pt`;
      element.querySelectorAll<HTMLElement>('[style*="font-size"]').forEach((child) => child.style.removeProperty('font-size'));
    });
  };

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    document.execCommand('defaultParagraphSeparator', false, 'p');
    page.addEventListener('input', resolveSizes);
    const showSelection = () => rangeRef.current && !rangeRef.current.collapsed && highlight(rangeRef.current);
    page.addEventListener('blur', showSelection);
    return () => {
      page.removeEventListener('input', resolveSizes);
      page.removeEventListener('blur', showSelection);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applySize = (size: number) => {
    sizeRef.current = size;
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand('fontSize', false, '7');
    resolveSizes();
    setFormat((current) => ({ ...current, size }));
  };

  /** Redonne au point d'insertion le style choisi pour la suite du texte, que le navigateur oublie. */
  const restoreStyle = () => {
    if (!rangeRef.current?.collapsed) return;
    document.execCommand('styleWithCSS', false, 'true');
    for (const toggle of ['bold', 'italic', 'underline'] as const) {
      if (isOn(toggle) !== format[toggle]) document.execCommand(toggle);
    }
    document.execCommand('fontName', false, format.font);
    document.execCommand('foreColor', false, format.color);
    if (format.size !== DEFAULT_STYLE.size) applySize(format.size);
  };

  /** Revient au document ; une liste déroulante lui avait pris le clavier. */
  const resume = () => {
    const isAway = !pageRef.current?.contains(document.activeElement);
    focus();
    if (isAway) restoreStyle();
  };

  const setSize = (size: number) => {
    resume();
    applySize(size);
  };

  const run = (command: string, value?: string) => {
    resume();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand(command, false, value);
    if (command === 'insertUnorderedList') tried('wordpad-mise-en-forme');
    // Changer le paragraphe fait oublier le style au navigateur.
    if (PARAGRAPH_COMMANDS.includes(command) && rangeRef.current?.collapsed) {
      restoreStyle();
      setFormat((current) => ({ ...current, ...paragraphFormat() }));
      return;
    }
    readFormat();
  };

  const setParagraph = ({ indent, tabs }: Partial<Pick<Format, 'indent' | 'tabs'>>) => {
    const page = pageRef.current;
    focus();
    const range = rangeRef.current;
    if (!page || !range) return;
    const blocks = [...page.querySelectorAll<HTMLElement>(BLOCKS)].filter((block) => range.intersectsNode(block));
    for (const block of blocks) {
      const current = layoutOfBlock(block);
      setLayout(block, indent ?? current.indent, tabs ?? current.tabs);
    }
    page.dispatchEvent(new Event('input', { bubbles: true }));
    readFormat();
  };

  return {
    format,
    hasSelection,
    range: rangeRef.current,
    focus,
    select,
    run,
    setSize,
    setParagraph,
  };
};
