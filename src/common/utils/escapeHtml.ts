/** Texte à glisser tel quel dans du HTML, attributs compris. */
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
