/** Fabrique, au moment du téléchargement, le fichier d'un programme d'Essayez-Moi. */
import i18n from 'i18next';

import { programContent } from '@/apps/Programs/exe/binary';
import { nativeProgram } from '@/apps/Programs/exe/format';
import { SharewareId, sharewareOf } from './catalog';
import { iconOf } from './icons';
import type { NativeSetup } from './native';

const setups = import.meta.glob<NativeSetup>('./*/setup.ts', { import: 'default' });

export const setupOf = (id: SharewareId): Promise<NativeSetup> => setups[`./${id}/setup.ts`]();

export const packageOf = async (id: SharewareId): Promise<{ content: string; dataUrl: string }> => {
  const { file, version, size } = sharewareOf(id);
  const { name, publisher, description, exe, setup } = await setupOf(id);
  const bytes = nativeProgram({
    about: { id, name: name[i18n.language.startsWith('en') ? 'en' : 'fr'], version, publisher, description, exe },
    icon: iconOf(id),
    native: { id, size },
    ...(setup && { setup: { file, ...setup } }),
  });
  return programContent(bytes, size);
};
