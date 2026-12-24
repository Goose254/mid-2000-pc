import { eventPosition } from '../screen/virtualScreen';

/** Un champ de texte garde le menu du navigateur, qui ne s'ouvre qu'à sa demande. */
const isTextField = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea') !== null);

/**
 * Windows ouvre le menu contextuel quand on relâche le bouton droit ; Linux et
 * macOS dès qu'on l'appuie, avant qu'on sache si l'on va glisser. On y retient
 * donc l'événement, et on le rejoue au relâchement, là où est le pointeur.
 */
export const alignContextMenu = (): void => {
  window.addEventListener(
    'contextmenu',
    (event) => {
      if ((event.buttons & 2) === 0 || isTextField(event.target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();

      const replay = (up: MouseEvent) => {
        if (up.button !== 2) return;
        window.removeEventListener('mouseup', replay, true);
        const { clientX, clientY, screenX, screenY, ctrlKey, shiftKey, altKey, metaKey } = up;
        // Après les gestes qui se terminent au relâchement, comme sous Windows.
        setTimeout(() => {
          const options = { bubbles: true, cancelable: true, view: window, button: 2, ...eventPosition(clientX, clientY), screenX, screenY, ctrlKey, shiftKey, altKey, metaKey };
          document.elementFromPoint(clientX, clientY)?.dispatchEvent(new MouseEvent('contextmenu', options));
        });
      };
      window.addEventListener('mouseup', replay, true);
    },
    true
  );
};
