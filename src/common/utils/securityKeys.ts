/**
 * Ctrl+Alt+Suppr, qui ouvre le Gestionnaire des tâches. Le vrai Windows garde
 * cette combinaison pour lui : Ctrl+Alt+Fin la remplace, comme dans le Bureau à distance.
 */
export const isSecurityKeys = ({ ctrlKey, altKey, key }: Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'key'>): boolean =>
  ctrlKey && altKey && (key === 'Delete' || key === 'End');
