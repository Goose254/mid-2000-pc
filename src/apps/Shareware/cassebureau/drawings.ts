import type { ToolId } from './wreck';

const drawings = import.meta.glob<string>('./tools/*.svg', { eager: true, query: '?raw', import: 'default' });
/** Dessin d'un outil, posé tel quel dans la page : sa peinture change de couleur, sa chaîne tourne. */
export const drawingOf = (tool: ToolId): { __html: string } => ({ __html: drawings[`./tools/${tool}.svg`] });
