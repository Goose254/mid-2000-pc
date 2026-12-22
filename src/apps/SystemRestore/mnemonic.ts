/** Lettre soulignée d'un texte écrit `&Suivant`. */
export const keyOf = (text: string): string | undefined => text.split('&')[1]?.[0].toLowerCase();
