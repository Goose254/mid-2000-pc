import { extensionOf, useFsStore } from '@/common/fs';
import { imageSource } from '@/common/wallpapers';
import { Bitmap, createBitmap, resizeCanvas } from './bitmap';

const MAX_SIZE = 1600;
const WHITE = [255, 255, 255, 255] as const;

export const blankSheet = (): Bitmap => createBitmap(480, 320, WHITE);

const contextOf = (width: number, height: number): CanvasRenderingContext2D => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true })!;
};

/** Points d'une image quelconque, réduite si elle dépasse la taille d'une feuille. */
export const decodeImage = async (source: string): Promise<Bitmap> => {
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = Math.min(1, MAX_SIZE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = contextOf(width, height);
  context.drawImage(image, 0, 0, width, height);
  // Une feuille n'est jamais transparente.
  return resizeCanvas(context.getImageData(0, 0, width, height), width, height, WHITE);
};

/** Lit un fichier image du disque virtuel. */
export const readImageFile = async (path: string): Promise<Bitmap> => {
  // « Nouveau > Image bitmap » crée un fichier vide : c'est une feuille blanche.
  if (useFsStore.getState().stat(path)?.size === 0) return blankSheet();
  const source = imageSource(path);
  if (!source) throw new Error(`Image illisible : ${path}`);
  return decodeImage(source);
};

export const toCanvas = (bitmap: Bitmap): HTMLCanvasElement => {
  const context = contextOf(bitmap.width, bitmap.height);
  context.putImageData(new ImageData(bitmap.data, bitmap.width, bitmap.height), 0, 0);
  return context.canvas;
};

/** Enregistre l'image : JPEG pour un `.jpg`, sans perte pour le reste. */
export const writeImageFile = (path: string, bitmap: Bitmap): void => {
  const isJpeg = ['jpg', 'jpeg'].includes(extensionOf(path));
  useFsStore.getState().writeFile(path, '', toCanvas(bitmap).toDataURL(isJpeg ? 'image/jpeg' : 'image/png', 0.9));
};
