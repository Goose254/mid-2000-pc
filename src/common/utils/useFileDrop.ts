import { RefObject, useEffect, useRef } from 'react';
import { FILES_DROPPED } from '@/common/stores/fileDragStore';

/** Fichiers lâchés, depuis l'Explorateur ou le Bureau, sur cet élément, qui porte aussi `data-drop-files`. */
export const useFileDrop = (element: RefObject<HTMLElement | null>, onDrop: (paths: string[]) => void): void => {
  const latest = useRef(onDrop);
  latest.current = onDrop;
  useEffect(() => {
    const target = element.current;
    const drop = (event: Event) => latest.current((event as CustomEvent<string[]>).detail);
    target?.addEventListener(FILES_DROPPED, drop);
    return () => target?.removeEventListener(FILES_DROPPED, drop);
  }, [element]);
};
