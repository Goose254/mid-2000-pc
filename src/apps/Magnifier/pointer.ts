/** Image et point actif du pointeur de la souris, pour le montrer grossi. */
export interface Pointer {
  url: string;
  hot: [x: number, y: number];
}

const drawing = (size: string, path: string, hot: [number, number]): Pointer => ({
  url: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" ${size} shape-rendering="crispEdges"><path d="${path}" stroke="#000"/></svg>`)}`,
  hot,
});

/** Barre de texte et croix : ces pointeurs-là viennent du système, pas de la page. */
const SYSTEM: Record<string, Pointer> = {
  text: drawing('width="7" height="16"', 'M0 .5h3m1 0h3M0 15.500h3m1 0h3M3.500 1v14', [3, 8]),
  crosshair: drawing('width="23" height="23"', 'M11.500 0v10m0 3v10M0 11.500h10m3 0h10', [11, 11]),
};

const known = new Map<string, Promise<Pointer>>();

/** Le point actif est écrit dans l'en-tête d'un fichier .cur. */
const read = async (url: string): Promise<Pointer> => {
  const data = new DataView(await (await fetch(url)).arrayBuffer());
  const isCursor = data.byteLength > 14 && data.getUint16(2, true) === 2;
  return { url, hot: isCursor ? [data.getUint16(10, true), data.getUint16(12, true)] : [0, 0] };
};

/** Pointeur décrit par la propriété CSS `cursor` calculée ; `null` s'il est caché ou inconnu. */
export const pointerOf = async (cursor: string): Promise<Pointer | null> => {
  const [, url, x, y] = /^url\("([^"]+)"\)(?: (\d+) (\d+))?/.exec(cursor) ?? [];
  if (!url) return SYSTEM[cursor] ?? null;
  if (x) return { url, hot: [Number(x), Number(y)] };
  if (!known.has(url)) known.set(url, read(url));
  return known.get(url)!.catch(() => null);
};
