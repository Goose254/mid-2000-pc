import { overlaps, Rect } from './geometry';

/*
 * Double de la page, dans un cadre à part.
 *
 * Un navigateur ne donne pas les pixels de l'écran : la Loupe grossit donc une
 * copie. Tout recopier à chaque changement coûterait cher ; chaque nœud garde
 * ici son double, et seuls les changements sont reportés, par paquets. Le cadre
 * a son propre document : pas d'identifiant en double, rien à lire ni à
 * atteindre au clavier, et les ascenseurs et textes recalés de la page, qui
 * surveillent le document principal, ne le voient pas.
 */

/** Temps entre deux reports : la Loupe suit sans ralentir la page. */
const FLUSH_MS = 50;
/** Les dessins (`canvas`) changent sans prévenir : ils sont relus à ce rythme. */
const CANVAS_MS = 100;

type State = 'hover' | 'active' | 'focus' | 'focus-visible' | 'focus-within';
/** Le double n'a ni souris ni clavier : ses états sont portés par des attributs, de même poids en CSS. */
const STATE_SELECTOR = /:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g;
const withStates = (css: string): string => css.replace(STATE_SELECTOR, '[data-mirror-$1]');

/** Adresses d'une feuille de style, comptées depuis la feuille et non depuis la page. */
const withBase = (css: string, base: string): string =>
  css.replace(/url\(\s*(['"]?)(?!data:|blob:|#)([^'")]+)\1\s*\)/g, (_, quote: string, url: string) => `url(${quote}${new URL(url, base).href}${quote})`);

/** L'écran agrandit et filtre déjà la Loupe avec le reste : la copie ne le refait pas. */
const NOT_COPIED = new Set(['autofocus', 'data-screen', 'data-colors', 'data-screen-off']);
const SKIPPED = new Set(['script', 'link', 'noscript']);
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const FIELDS = 'input, textarea, select';
const SCROLLED = '[data-scrollable], [data-overlayscrollbars-viewport]';

/** Éléments sous un évènement, du plus précis au plus large, à travers les arbres d'ombre. */
const pathOf = (event: Event): Element[] => event.composedPath().filter((target): target is Element => target instanceof Element);

export class PageMirror {
  readonly document: Document;
  private readonly twins = new WeakMap<Node, Node>();
  private readonly observer = new MutationObserver((records) => this.note(records));
  private readonly headObserver = new MutationObserver(() => this.syncStyles());
  private readonly sheets = new Map<string | Element, HTMLStyleElement>();
  private readonly marked: Record<State, Element[]> = { hover: [], active: [], focus: [], 'focus-visible': [], 'focus-within': [] };
  private readonly listeners = new AbortController();
  private changes: MutationRecord[] = [];
  private flushTimer = 0;
  private readonly canvasTimer: number;

  /**
   * @param frame cadre déjà chargé, de la taille de l'écran
   * @param skipped élément de la page à ne pas recopier : la Loupe elle-même
   * @param visible partie de la page montrée en ce moment
   */
  constructor(
    frame: HTMLIFrameElement,
    private readonly skipped: Element,
    private readonly visible: () => Rect
  ) {
    this.document = frame.contentDocument!;
    const { documentElement: root, body, head } = document;

    this.twins.set(root, this.document.documentElement);
    this.twins.set(body, this.document.body);
    for (const element of [root, body]) for (const { name } of element.attributes) this.syncAttribute(element, name);
    this.syncStyles();
    this.syncChildren(body);
    this.syncFields(document);
    this.syncScroll(document);

    this.watch(root);
    this.headObserver.observe(head, { childList: true, subtree: true, characterData: true });
    const options = { capture: true, passive: true, signal: this.listeners.signal };
    head.addEventListener('load', () => this.syncStyles(), options);
    document.addEventListener('scroll', (event) => this.handleScroll(event), options);
    for (const type of ['input', 'change', 'click']) document.addEventListener(type, () => this.schedule(), options);
    document.addEventListener('pointerover', (event) => this.mark('hover', pathOf(event)), options);
    document.addEventListener('pointerdown', (event) => this.mark('active', pathOf(event)), options);
    for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => this.mark('active', []), options);
    for (const type of ['focusin', 'focusout']) document.addEventListener(type, () => this.schedule(), options);
    this.canvasTimer = window.setInterval(() => this.refreshCanvases(), CANVAS_MS);
    this.markFocus();
  }

  dispose(): void {
    this.observer.disconnect();
    this.headObserver.disconnect();
    this.listeners.abort();
    window.clearTimeout(this.flushTimer);
    window.clearInterval(this.canvasTimer);
  }

  private watch(root: Node): void {
    this.observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
  }

  private note(records: MutationRecord[]): void {
    // Seule une copie déjà faite peut changer ; le contenu de l'en-tête n'en a pas.
    const known = records.filter(({ target }) => this.twins.has(target));
    if (known.length === 0) return;
    this.changes.push(...known);
    this.schedule();
  }

  private schedule(): void {
    this.flushTimer ||= window.setTimeout(() => this.flush(), FLUSH_MS);
  }

  private flush(): void {
    this.flushTimer = 0;
    const parents = new Set<Node>();
    const attributes = new Map<Element, Set<string>>();
    const texts = new Set<Node>();
    for (const { type, target, attributeName } of this.changes) {
      if (type === 'childList') parents.add(target);
      else if (type === 'characterData') texts.add(target);
      else if (attributeName) attributes.set(target as Element, (attributes.get(target as Element) ?? new Set()).add(attributeName));
    }
    this.changes = [];
    parents.forEach((parent) => this.syncChildren(parent));
    texts.forEach((text) => {
      const twin = this.twins.get(text);
      if (twin) twin.nodeValue = this.textOf(text);
    });
    attributes.forEach((names, element) => names.forEach((name) => this.syncAttribute(element, name)));
    if (parents.size > 0) this.syncScroll(document);
    this.syncFields(document);
    this.markFocus();
    // Un élément recopié depuis a perdu ses marques.
    this.mark('hover', this.marked.hover);
  }

  private textOf(node: Node): string {
    const text = node.nodeValue ?? '';
    return node.parentNode?.nodeName === 'STYLE' ? withStates(text) : text;
  }

  private syncAttribute(element: Element, name: string): void {
    const twin = this.twins.get(element) as Element | undefined;
    const attribute = element.getAttributeNode(name);
    if (!twin || NOT_COPIED.has(name)) return;
    if (attribute) twin.setAttributeNS(attribute.namespaceURI, attribute.name, attribute.value);
    else twin.removeAttribute(name);
  }

  private syncChildren(parent: Node): void {
    const twin = this.twins.get(parent);
    if (!twin) return;
    const wanted: Node[] = [];
    for (const child of parent.childNodes) {
      if (child === this.skipped || SKIPPED.has((child as Element).localName) || child.nodeType === Node.COMMENT_NODE) continue;
      wanted.push(this.twins.get(child) ?? this.copy(child));
    }
    const kept = new Set(wanted);
    for (const child of [...twin.childNodes]) if (!kept.has(child)) twin.removeChild(child);
    wanted.forEach((child, index) => {
      if (twin.childNodes[index] !== child) twin.insertBefore(child, twin.childNodes[index] ?? null);
    });
  }

  private copy(node: Node): Node {
    const twin = this.document.importNode(node, false);
    this.twins.set(node, twin);
    if (node.nodeType === Node.TEXT_NODE) twin.nodeValue = this.textOf(node);
    if (!(node instanceof Element)) return twin;
    (twin as Element).removeAttribute('autofocus');
    this.syncChildren(node);
    if (node.shadowRoot) {
      this.twins.set(node.shadowRoot, (twin as Element).attachShadow({ mode: 'open' }));
      this.syncChildren(node.shadowRoot);
      this.watch(node.shadowRoot);
    }
    if (node instanceof HTMLCanvasElement) this.drawCanvas(node);
    return twin;
  }

  /** Feuilles de style, dans l'ordre de la page. */
  private syncStyles(): void {
    const found = new Set<string | Element>();
    for (const element of document.head.querySelectorAll<HTMLStyleElement | HTMLLinkElement>('style, link[rel=stylesheet]')) {
      const key = element instanceof HTMLLinkElement ? element.href : element;
      found.add(key);
      let twin = this.sheets.get(key);
      if (!twin) {
        twin = this.document.createElement('style');
        this.sheets.set(key, twin);
        // Le texte d'origine : relu dans le navigateur, un raccourci à variables perdrait des valeurs.
        if (typeof key === 'string') void this.loadStyle(twin, key);
      }
      if (element instanceof HTMLStyleElement) {
        const css = withStates(element.textContent ?? '');
        if (twin.textContent !== css) twin.textContent = css;
      }
      this.document.head.append(twin);
    }
    for (const [key, twin] of this.sheets) {
      if (found.has(key)) continue;
      twin.remove();
      this.sheets.delete(key);
    }
  }

  private async loadStyle(twin: HTMLStyleElement, url: string): Promise<void> {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) twin.textContent = withStates(withBase(await response.text(), url));
  }

  /** Ce qu'un champ contient n'est pas dans ses attributs. */
  private syncFields(root: Document): void {
    for (const field of root.querySelectorAll<Field>(FIELDS)) {
      const twin = this.twins.get(field) as Field | undefined;
      if (!twin || field.type === 'file') continue;
      if (twin.value !== field.value) twin.value = field.value;
      if (field.localName !== 'input') continue;
      const [from, to] = [field as HTMLInputElement, twin as HTMLInputElement];
      if (to.checked !== from.checked) to.checked = from.checked;
      if (to.indeterminate !== from.indeterminate) to.indeterminate = from.indeterminate;
    }
  }

  private syncScroll(root: Document): void {
    for (const element of root.querySelectorAll(SCROLLED)) this.copyScroll(element);
  }

  private copyScroll(element: Element): void {
    const twin = this.twins.get(element) as Element | undefined;
    if (!twin) return;
    const { scrollTop, scrollLeft } = element;
    if (twin.scrollTop !== scrollTop) twin.scrollTop = scrollTop;
    if (twin.scrollLeft !== scrollLeft) twin.scrollLeft = scrollLeft;
  }

  private handleScroll(event: Event): void {
    const [target] = event.composedPath();
    if (target instanceof Element) this.copyScroll(target);
  }

  private drawCanvas(canvas: HTMLCanvasElement): void {
    const twin = this.twins.get(canvas) as HTMLCanvasElement | undefined;
    if (!twin || canvas.width === 0 || canvas.height === 0) return;
    const context = twin.getContext('2d');
    context?.clearRect(0, 0, twin.width, twin.height);
    context?.drawImage(canvas, 0, 0);
  }

  /** Redessine les seuls dessins que la Loupe montre. */
  private refreshCanvases(): void {
    const canvases = document.querySelectorAll('canvas');
    if (canvases.length === 0) return;
    const view = this.visible();
    for (const canvas of canvases) if (overlaps(canvas.getBoundingClientRect(), view)) this.drawCanvas(canvas);
  }

  private mark(state: State, elements: Element[]): void {
    const before = this.marked[state];
    const next = new Set(elements);
    for (const element of before) if (!next.has(element)) (this.twins.get(element) as Element | undefined)?.removeAttribute(`data-mirror-${state}`);
    for (const element of next) (this.twins.get(element) as Element | undefined)?.toggleAttribute(`data-mirror-${state}`, true);
    this.marked[state] = elements;
  }

  private markFocus(): void {
    const focused = document.activeElement;
    const chain: Element[] = [];
    for (let element = focused; element; element = element.parentElement) chain.push(element);
    this.mark('focus', focused ? [focused] : []);
    this.mark('focus-visible', focused?.matches(':focus-visible') ? [focused] : []);
    this.mark('focus-within', chain);
  }
}
