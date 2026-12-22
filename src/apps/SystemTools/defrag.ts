/** Carte d'un disque et sa défragmentation. */
export type Cluster = 'free' | 'contiguous' | 'fragmented' | 'system';

export const CLUSTERS = 240;

/** Nombre pseudo-aléatoire entre 0 et 1, le même pour une même graine. */
const noise = (seed: number): number => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

/** Carte d'un disque : la même graine donne la même carte. */
export const diskMap = (seed: number, usedRatio: number, fragmentedRatio: number): Cluster[] =>
  Array.from({ length: CLUSTERS }, (_, index) => {
    if (index > CLUSTERS * 0.42 && index < CLUSTERS * 0.47) return 'system';
    // Les fichiers se tassent au début du disque.
    if (noise(seed + index) > Math.min(1, usedRatio * 1.9) * (1 - (index / CLUSTERS) * 0.75)) return 'free';
    return noise(seed * 3 + index * 7) < fragmentedRatio ? 'fragmented' : 'contiguous';
  });

/** Même disque, une fois rangé : tout est contigu, au début, autour des fichiers système. */
export const tidyMap = (map: Cluster[]): Cluster[] => {
  let files = map.filter((cluster) => cluster === 'contiguous' || cluster === 'fragmented').length;
  return map.map((cluster) => {
    if (cluster === 'system') return cluster;
    files -= 1;
    return files >= 0 ? 'contiguous' : 'free';
  });
};

/** Disque pendant la défragmentation, de 0 à 1 : rangé avant la tête, déjà vidé en fin de disque. */
export const defragmentedMap = (map: Cluster[], progress: number): Cluster[] => {
  if (progress >= 1) return tidyMap(map);
  const head = Math.floor(progress * map.length);
  const tidy = tidyMap(map);
  const isFile = (cluster: Cluster) => cluster === 'contiguous' || cluster === 'fragmented';
  const next = [...tidy.slice(0, head), ...map.slice(head)];
  let extra = tidy.slice(0, head).filter(isFile).length - map.slice(0, head).filter(isFile).length;
  for (let index = map.length - 1; index >= head && extra > 0; index--) {
    if (!isFile(next[index])) continue;
    next[index] = 'free';
    extra -= 1;
  }
  return next;
};

export const fragmentation = (map: Cluster[]): number => {
  const files = map.filter((cluster) => cluster === 'contiguous' || cluster === 'fragmented').length;
  return files === 0 ? 0 : map.filter((cluster) => cluster === 'fragmented').length / files;
};
