import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openPath } from '@/apps/openPath';
import { useFsStore } from '@/common/fs';
import { useStartupStore } from '@/common/stores/startupStore';
import { runCommand } from '@/components/organisms/RunDialog/runCommand';
import { useCustomRegistry, writeValue } from '../registry';
import { enabledStartupItems, runStartupItems, startupItems } from '../startupItems';

vi.mock('@/apps/openPath', () => ({ openPath: vi.fn(() => 'opened') }));
vi.mock('@/components/organisms/RunDialog/runCommand', () => ({ runCommand: vi.fn(() => 'opened') }));

const RUN = 'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const names = (items: { name: string }[]) => items.map(({ name }) => name);

describe('Démarrage de la session', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useFsStore.getState().reset();
    useCustomRegistry.getState().change({ keys: [], values: [] });
    useStartupStore.getState().change({ disabled: [] });
  });

  it('liste ce que Windows y met, sans le relancer', () => {
    expect(names(startupItems())).toEqual(['NvCplDaemon', 'ctfmon']);
    runStartupItems();
    expect(runCommand).not.toHaveBeenCalled();
  });

  it('lance le dossier « Démarrage » et les valeurs ajoutées à Run', () => {
    const file = `${SPECIAL_PATHS.startup}\\Courses.txt`;
    useFsStore.getState().writeFile(file, 'pain');
    writeValue({ path: RUN, name: 'Calculatrice', type: 'REG_SZ', data: 'calc' });
    runStartupItems();
    expect(openPath).toHaveBeenCalledExactlyOnceWith(file);
    expect(runCommand).toHaveBeenCalledExactlyOnceWith('calc');
  });

  it('laisse de côté ce que msconfig a décoché, et les valeurs vides', () => {
    writeValue({ path: RUN, name: 'Calculatrice', type: 'REG_SZ', data: 'calc' });
    writeValue({ path: RUN, name: 'Vide', type: 'REG_SZ', data: '' });
    const { id } = startupItems().find(({ name }) => name === 'Calculatrice')!;
    useStartupStore.getState().change({ disabled: [id] });
    expect(names(startupItems())).toContain('Calculatrice');
    expect(names(startupItems())).not.toContain('Vide');
    expect(names(enabledStartupItems())).not.toContain('Calculatrice');
    runStartupItems();
    expect(runCommand).not.toHaveBeenCalled();
  });
});
