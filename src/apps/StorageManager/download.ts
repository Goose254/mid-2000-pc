import type { ContentItem } from './inventory';

/** Remet un fichier au vrai ordinateur, par le téléchargement du navigateur. */
export const download = (name: string, content: Blob): void => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  // Le navigateur lit l'adresse après le clic : elle doit lui survivre un moment.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
};

/** Un contenu du disque redevient le fichier qu'il était. */
export const contentBlob = async ({ text }: ContentItem): Promise<Blob> =>
  text.startsWith('data:') ? (await fetch(text)).blob() : new Blob([text], { type: 'text/plain' });
