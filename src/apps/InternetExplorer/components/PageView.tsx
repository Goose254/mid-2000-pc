import React, { useEffect, useRef } from 'react';
import styles from './browser.module.scss';

import { resolveLink } from '../address';
import { followTips } from '../tipsSite';
import { optionsStyle, useWebOptions } from '../webOptions';

/** Taille, police et liens d'une page qui ne dit rien de son apparence. */
const DEFAULT_STYLE = `
  :host { display: block; }
  .page-body { box-sizing: border-box; min-height: 100%; padding: 10px 8px; background: #fff; color: #000; font: 16px 'Times New Roman', Times, serif; }
  a { color: #00f; text-decoration: underline; cursor: var(--cursor-pointer); }
  img { max-width: 100%; }
`;

export interface PageViewHandlers {
  onNavigate: (url: string) => void;
  /** Adresse du lien survolé, pour la barre d'état. */
  onHover: (url: string | null) => void;
  /** Clic droit, sur un lien ou ailleurs. */
  onMenu: (menu: { x: number; y: number; link: string | null }) => void;
}

interface PageViewProps extends PageViewHandlers {
  /** Racine de la page, de classe `page-body`. */
  root: HTMLElement;
  /** Adresse de la page, à laquelle ses liens se rapportent. */
  url: string;
  /** Zoom de « Taille du texte ». */
  zoom: number;
}

/**
 * Page affichée dans un arbre d'ombre : ses styles ne débordent pas sur le
 * Bureau, et les événements de souris continuent d'atteindre les fenêtres.
 */
export const PageView: React.FC<PageViewProps> = ({ root: page, url, zoom, onNavigate, onHover, onMenu }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const handlersRef = useRef({ url, onNavigate, onHover, onMenu });
  handlersRef.current = { url, onNavigate, onHover, onMenu };

  const options = useWebOptions((state) => state.settings);
  const optionsRef = useRef<HTMLStyleElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = DEFAULT_STYLE;
    optionsRef.current = document.createElement('style');
    optionsRef.current.textContent = optionsStyle(useWebOptions.getState().settings);
    root.replaceChildren(style, page, optionsRef.current);
    viewRef.current?.scrollTo(0, 0);
    handlersRef.current.onHover(null);

    /** Va à l'endroit que désigne la fin de l'adresse, et le marque : `:target` ignore les adresses d'ici. */
    const goTo = (anchor: string | undefined) => {
      const element = anchor && root.getElementById(anchor);
      if (!element) return;
      root.querySelector('[data-target]')?.removeAttribute('data-target');
      element.setAttribute('data-target', '');
      element.scrollIntoView();
    };
    goTo(handlersRef.current.url.split('#')[1]);
    const unfollow = followTips(page);

    const linkOf = (event: Event): string | null => {
      const anchor = (event.target as Element).closest?.('a[href]');
      const href = anchor?.getAttribute('href');
      return href ? resolveLink(href, handlersRef.current.url) : null;
    };
    const handleClick = (event: Event) => {
      const link = linkOf(event);
      if (!link) return;
      event.preventDefault();
      const [target, anchor] = link.split('#');
      if (anchor && target === handlersRef.current.url.split('#')[0]) goTo(anchor);
      else handlersRef.current.onNavigate(link);
    };
    const handleSubmit = (event: Event) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      const fields = new URLSearchParams();
      new FormData(form).forEach((value, key) => typeof value === 'string' && fields.set(key, value));
      const action = resolveLink(form.getAttribute('action') ?? '', handlersRef.current.url).replace(/\?.*$/, '');
      handlersRef.current.onNavigate(`${action}?${fields.toString()}`);
    };
    const handleHover = (event: Event) => handlersRef.current.onHover(linkOf(event));
    const handleMenu = (event: Event) => {
      // Un champ garde son propre menu.
      if ((event.target as Element).closest?.('input, textarea')) return;
      event.preventDefault();
      const { clientX, clientY } = event as MouseEvent;
      handlersRef.current.onMenu({ x: clientX, y: clientY, link: linkOf(event) });
    };
    root.addEventListener('contextmenu', handleMenu);
    root.addEventListener('click', handleClick);
    root.addEventListener('submit', handleSubmit);
    root.addEventListener('mouseover', handleHover);
    return () => {
      unfollow?.();
      root.removeEventListener('contextmenu', handleMenu);
      root.removeEventListener('click', handleClick);
      root.removeEventListener('submit', handleSubmit);
      root.removeEventListener('mouseover', handleHover);
    };
  }, [page]);

  useEffect(() => {
    if (optionsRef.current) optionsRef.current.textContent = optionsStyle(options);
  }, [options]);

  return (
    <div ref={viewRef} className={styles.view} tabIndex={-1}>
      <div ref={hostRef} data-page="" className={styles.page} style={{ zoom }} />
    </div>
  );
};
