/**
 * Prépare un document HTML pour l'afficher dans la fenêtre. Les pages peuvent
 * venir du disque virtuel, donc de n'importe qui : rien n'y est exécutable.
 */
const FORBIDDEN = 'script, iframe, frame, object, embed, link, meta, base, noscript, template';
const URL_ATTRIBUTES = ['href', 'src', 'action', 'formaction', 'background', 'xlink:href'];

/** `body { ... }` vise la racine de la page, qui n'est pas ici un vrai `<body>`. */
const scopeStyles = (css: string): string =>
  css.replace(/@import[^;]*;?/gi, '').replace(/(^|[\s,}>])(?:html|body|:root)(?=[\s,{.:#[>])/gi, '$1.page-body');

export interface PreparedPage {
  title: string;
  /** Racine à insérer, de classe `page-body`. */
  root: HTMLElement;
}

export const preparePage = (html: string): PreparedPage => {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  parsed.querySelectorAll(FORBIDDEN).forEach((element) => element.remove());
  for (const element of parsed.querySelectorAll('*')) {
    for (const { name, value } of [...element.attributes]) {
      const isScript = URL_ATTRIBUTES.includes(name.toLowerCase()) && /^\s*(javascript|vbscript|data:text)/i.test([...value].filter((char) => char > ' ').join(''));
      if (name.toLowerCase().startsWith('on') || isScript) element.removeAttribute(name);
    }
  }

  const root = document.createElement('div');
  root.className = 'page-body';
  for (const { name, value } of parsed.body.attributes) {
    if (name === 'bgcolor') root.style.backgroundColor = value;
    else if (name === 'text') root.style.color = value;
    else if (name === 'style') root.style.cssText += value;
    else if (name === 'class') root.className += ` ${value}`;
  }
  parsed.querySelectorAll('style').forEach((style) => {
    const scoped = document.createElement('style');
    scoped.textContent = scopeStyles(style.textContent ?? '');
    style.remove();
    root.append(scoped);
  });
  root.append(...parsed.body.childNodes);
  return { title: parsed.title.trim(), root };
};
