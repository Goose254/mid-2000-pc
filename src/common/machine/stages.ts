/** Ce que chaque écran, du BIOS à l'arrêt, demande à la machine. */
import type { BootStage } from '@/App';
import type { Work } from './activity';

interface StageNoise {
  /** Travail tant que l'écran est là. */
  work?: Work;
  /** Secondes de disque à son arrivée. */
  burst?: number;
  /** Windows tourne : il va voir de temps en temps quelque chose sur le disque. */
  isWindows?: boolean;
}

const NOTHING: StageNoise = {};

const STAGES: Partial<Record<BootStage, StageNoise>> = {
  boot: { burst: 0.5 },
  recovery: { burst: 1.2 },
  'windows-boot': { work: 'boot' },
  'graphical-setup': { work: 'setup' },
  'first-run': { burst: 1, isWindows: true },
  logon: { burst: 1.2, isWindows: true },
  'windows-splash-screen': { work: 'session' },
  // Le Bureau est là, mais tout n'est pas encore chargé.
  desktop: { burst: 6, isWindows: true },
  logoff: { work: 'shutdown' },
  'shutting-down': { work: 'shutdown' },
  bsod: { work: 'memoryDump' },
};

export const noiseOf = (stage: BootStage): StageNoise => STAGES[stage] ?? NOTHING;
