/** Fichiers de l'émulateur et de KolibriOS, chargés au moment de s'en servir (`programs/kolibrios`). */
import biosUrl from '../../../../programs/kolibrios/seabios/seabios.bin?url';
import vgaBiosUrl from '../../../../programs/kolibrios/seabios/vgabios.bin?url';
import scriptUrl from '../../../../programs/kolibrios/v86/libv86.mjs?url';
import wasmUrl from '../../../../programs/kolibrios/v86/v86.wasm?url';
import imageUrl from '../../../../programs/kolibrios/kolibri.img?url';
import type { V86Constructor } from './v86';

const load = async (url: string): Promise<ArrayBuffer> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Fichier introuvable : ${url}`);
  return response.arrayBuffer();
};

let image: Promise<Uint8Array> | null = null;

/** La disquette d'origine, gardée en mémoire une fois lue ; un échec se retente. */
export const kolibriImage = (): Promise<Uint8Array> => {
  image ??= load(imageUrl).then(
    (bytes) => new Uint8Array(bytes),
    (error: unknown) => {
      image = null;
      throw error;
    }
  );
  return image;
};

export interface EmulatorParts {
  V86: V86Constructor;
  bios: ArrayBuffer;
  vgaBios: ArrayBuffer;
  wasm: ArrayBuffer;
}

export const emulatorParts = async (): Promise<EmulatorParts> => {
  const [{ V86 }, bios, vgaBios, wasm] = await Promise.all([
    import(/* @vite-ignore */ scriptUrl) as Promise<{ V86: V86Constructor }>, load(biosUrl), load(vgaBiosUrl), load(wasmUrl),
  ]);
  return { V86, bios, vgaBios, wasm };
};
