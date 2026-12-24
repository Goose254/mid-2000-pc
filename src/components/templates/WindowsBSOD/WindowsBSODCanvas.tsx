import React, { useEffect, useRef } from 'react';

import { isDriverFile } from '@/common/stores/systemStore';

interface WindowsBSODCanvasProps {
  /** Processus critique terminé (`csrss.exe`), ou pilote en faute (`nv4_mini.sys`). */
  processName: string;
  /** Appelé après quelques secondes pour enchaîner sur le redémarrage. */
  onComplete: () => void;
  /** Délai avant redémarrage (ms). */
  delayMs?: number;
}

// Résolution VGA authentique : dessinée à 640×480 puis étirée par le wrapper
// `Display` (ratio 4:3 + lissage = flou CRT de la police), comme les écrans BIOS.
const WIDTH = 640;
const HEIGHT = 480;

// Bloc de texte aligné à gauche, tout en haut à gauche et quasiment sans
// marge, comme le vrai écran bleu de Windows XP (le texte occupe l'écran).
const LEFT = 14;
const TOP = 28; // ligne de base de la première ligne
const LINE_HEIGHT = 16;
const FONT_SIZE = 13;
const BG = '#0000AA';
/** Le clic ou la touche qui a provoqué l'erreur ne doit pas déjà redémarrer. */
const KEY_DELAY_MS = 600;

/**
 * Écran bleu de la mort (BSOD) Windows XP, rendu au canvas.
 *
 * Reproduit l'erreur système fatale `c000021a` provoquée par la terminaison
 * d'un processus système critique (csrss.exe, winlogon.exe, lsass.exe, ...).
 * Le composant est destiné à être enveloppé dans `<Display width={640}
 * height={480}>` (comme le BIOS) : le canvas est dessiné à 640×480 puis
 * agrandi par Display, ce qui donne le bon ratio d'écran et le léger flou de
 * la police. Sur une touche, ou après quelques secondes, la machine « redémarre » via
 * `onComplete` (retour au BIOS).
 */
export const WindowsBSODCanvas: React.FC<WindowsBSODCanvasProps> = ({
  processName,
  onComplete,
  delayMs = 12000,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDriver = isDriverFile(processName);
    // Le texte d'un pilote est plus long : il commence plus haut.
    const top = isDriver ? TOP - 12 : TOP;
    const lines = [
      'A problem has been detected and Windows has been shut down to prevent',
      'damage to your computer.',
      ...(isDriver ? ['', 'DRIVER_IRQL_NOT_LESS_OR_EQUAL'] : []),
      '',
      "If this is the first time you've seen this Stop error screen,",
      'restart your computer. If this screen appears again, follow',
      'these steps:',
      '',
      'Check to make sure any new hardware or software is properly installed.',
      'If this is a new installation, ask your hardware or software manufacturer',
      'for any Windows updates you might need.',
      '',
      'If problems continue, disable or remove any newly installed hardware',
      'or software. Disable BIOS memory options such as caching or shadowing.',
      'If you need to use Safe Mode to remove or disable components, restart',
      'your computer, press F8 to select Advanced Startup Options, and then',
      'select Safe Mode.',
      '',
      'Technical information:',
      '',
      ...(isDriver
        ? ['*** STOP: 0x000000D1 (0x0000000C, 0x00000002, 0x00000000, 0xF6E1B3A7)', '', `***  ${processName} - Address F6E1B3A7 base at F6D9C000, DateStamp 43fbce71`]
        : ['*** STOP: c000021a {Fatal System Error}', `The ${processName} system process terminated unexpectedly`, 'with a status of 0xc0000005 (0x00000000 0x00000000).']),
      '',
      'Beginning dump of physical memory',
      'Physical memory dump complete.',
      'Contact your system administrator or technical support group for further',
      'assistance.',
    ];

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = '#ffffff';
    ctx.font = `${FONT_SIZE}px "Lucida Console", "Consolas", monospace`;
    ctx.textBaseline = 'alphabetic';

    lines.forEach((line, i) => {
      if (line) ctx.fillText(line, LEFT, top + i * LINE_HEIGHT);
    });
  }, [processName]);

  useEffect(() => {
    const timer = setTimeout(onComplete, delayMs);
    // Une touche ou un clic redémarre tout de suite. La capture évite que la
    // touche n'agisse aussi sur le BIOS qui suit.
    const restart = (event: Event) => {
      if (performance.now() - start < KEY_DELAY_MS) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onComplete();
    };
    const start = performance.now();
    window.addEventListener('keydown', restart, true);
    window.addEventListener('pointerdown', restart, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', restart, true);
      window.removeEventListener('pointerdown', restart, true);
    };
  }, [onComplete, delayMs]);

  return <canvas ref={canvasRef} style={{ display: 'block', cursor: 'none' }} />;
};

export default WindowsBSODCanvas;
