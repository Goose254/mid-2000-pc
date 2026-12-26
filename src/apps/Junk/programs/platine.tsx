import type { NativeProgram } from '@/apps/Shareware/native';
import { centered, endsWith } from '@/apps/Shareware/windows';
import { useWindowsStore } from '@/common/stores/windowsStore';
import i18n from '@/i18n';
import { Refusal } from '../Refusal';

/** Le « désinstalleur » d'AntiVirus Titan. */
const platine: NativeProgram = {
  start: ({ pid, name, icon, quit }) => {
    const windowId = `${pid}_main`;
    useWindowsStore.getState().openWindow(windowId, pid, i18n.t('Programs:uninstall.title', { name }), <Refusal icon={icon} onClose={quit} />, <img src={icon} alt="" />, {
      ...centered({ width: 400, height: 196 }),
      fixedSize: true,
      buttons: { minimize: { visible: false, enabled: false }, maximize: { visible: false, enabled: false } },
    });
    endsWith(windowId, quit);
    return { stop: () => undefined };
  },
};

export default platine;
