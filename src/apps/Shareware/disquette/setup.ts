import type { NativeSetup } from '../native';

/** Pas d'installation : il sert une fois, et laisse une disquette derrière lui. */
const disquette: NativeSetup = {
  name: { fr: 'Disquette de Julien', en: "Julien's floppy" },
  publisher: 'Julien (Bidouille PC)',
  description: { fr: 'Écrit un système entier sur une disquette', en: 'Writes a whole system on a floppy' },
  exe: 'disquette.exe',
};

export default disquette;
