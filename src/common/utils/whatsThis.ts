/** Évènement lancé par le bouton « ? » : le prochain clic demande une explication. */
export const WHATS_THIS_EVENT = 'whats-this';

export const startWhatsThis = () => window.dispatchEvent(new CustomEvent(WHATS_THIS_EVENT));
