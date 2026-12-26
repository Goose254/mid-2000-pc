import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './BiosScreen.module.scss';

import { clearCmos, cmosOption, isPasswordValid, loadCmos, passwordRequired } from '@/common/bios/cmos';
import BiosLogo from '@/assets/bios-logo.png';
import BiosEnergyStarLogo from '@/assets/bios-energy-star-logo.png';
import { playHeadSteps } from '@/common/sound/driveNoise';
import { playFile } from '@/common/sound/playSound';
import { tried } from '@/common/tips/triedStore';
import PostBeep from '@/assets/sounds/post-beep.mp3';
import type { BootMenu } from '../BootLoader/BootLoader';

const WIDTH = 800;
const HEIGHT = 600;
const FONT = "16px 'PerfectDOS'";
const GREY = '#888';
const WHITE = '#FFF';

/** Mémoire installée : 2 Go, en Ko. */
const TOTAL_MEMORY = 2097152;
const MEMORY_LINE = 3;

const POST_LINES = [
  'ASUS A8N-SLI Premium ACPI BIOS Revision 1011-001',
  '',
  'Main Processor: AMD Athlon(tm) 64 Processor 4000+',
  '', // Test de la mémoire, voir `memoryText`.
  'Memory information: DDR 400 Dual Channel, 128-bit',
  '',
  'Chipset Model: nForce 4',
  'Primary IDE Master   : ST3120026AS 3.06',
  'Primary IDE Slave    : None',
  'Secondary IDE Master : PLEXTOR DVDR   PX-716A 1.02',
  'Secondary IDE Slave  : None',
];
/** Les quatre lignes IDE s'affichent d'un coup. */
const IDE_LINE = 7;

const LINE_MS = 400;
const MAX_PASSWORD_LENGTH = 8;
const MAX_ATTEMPTS = 3;

/** Touches qui ouvrent le Setup ; Retour arrière est la touche « delete » d'un Mac. */
const SETUP_KEYS = ['Delete', 'Backspace', 'F2'];

type Phase =
  | { kind: 'post' }
  | { kind: 'password'; buffer: string; attempts: number }
  | { kind: 'cleared' };

const memoryText = (tested: number): string =>
  tested < TOTAL_MEMORY
    ? `Memory Testing: ${tested}K`
    : `Memory Testing: ${TOTAL_MEMORY}K OK (Installed Memory: ${TOTAL_MEMORY}K)`;

const loadImage = (source: string): HTMLImageElement => {
  const image = new Image();
  image.src = source;
  return image;
};

interface BiosScreenCanvasProps {
  /** Fin des tests : le Setup, ou l'amorçage, avec le menu demandé par F8 ou F12. */
  onComplete: (stage: 'bios-setup' | 'boot', menu?: BootMenu | null) => void;
}

/**
 * Démarrage du PC (POST) : test de la mémoire et liste des lecteurs, puis le
 * Setup ou l'amorçage. Échap passe le test de la mémoire ; Entrée, Espace ou un
 * clic passent tout l'écran. F12 fait choisir le lecteur, F8 l'option de Windows.
 */
const BiosScreenCanvas: React.FC<BiosScreenCanvasProps> = ({ onComplete }) => {
  const { t } = useTranslation('common', { keyPrefix: 'boot' });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images] = useState(() => ({ award: loadImage(BiosLogo), energy: loadImage(BiosEnergyStarLogo) }));
  const [cmos, setCmos] = useState(loadCmos);

  const [lineCount, setLineCount] = useState(0);
  const [memory, setMemory] = useState(0);
  const [entersSetup, setEntersSetup] = useState(false);
  const [menu, setMenu] = useState<BootMenu | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'post' });

  const isTestingMemory = lineCount === MEMORY_LINE + 1 && memory < TOTAL_MEMORY;
  const isPostDone = lineCount >= POST_LINES.length;

  // Les lignes arrivent une à une, et attendent la fin du test de la mémoire.
  useEffect(() => {
    if (phase.kind !== 'post' || isTestingMemory || isPostDone) return;
    const timer = setTimeout(() => setLineCount(lineCount === IDE_LINE ? POST_LINES.length : lineCount + 1), LINE_MS);
    return () => clearTimeout(timer);
  }, [phase.kind, lineCount, isTestingMemory, isPostDone]);

  // « Quick Power On Self Test » : un test quatre fois plus court.
  const memoryStep = cmosOption(cmos, 'advbios', 'quickpost') === 'Enabled' ? 16384 : 4096;
  useEffect(() => {
    if (!isTestingMemory) return;
    const timer = setInterval(() => setMemory((tested) => Math.min(TOTAL_MEMORY, tested + memoryStep)), 10);
    return () => clearInterval(timer);
  }, [isTestingMemory, memoryStep]);

  // Le navigateur bloque le son tant que l'on n'a pas touché la page.
  const isBeeping = lineCount === 1;
  useEffect(() => {
    if (isBeeping) playFile(PostBeep);
  }, [isBeeping]);

  // « Boot Up Floppy Seek » : le lecteur de disquettes vérifie qu'il sait retrouver sa première piste.
  const seeksFloppy = lineCount === IDE_LINE && cmosOption(cmos, 'advbios', 'floppyseek') === 'Enabled';
  useEffect(() => {
    if (seeksFloppy) playHeadSteps(40, 0.36);
  }, [seeksFloppy]);

  /** Quitte le POST ; `isUnlocked` une fois le mot de passe donné. */
  const finish = useCallback(
    (isUnlocked: boolean) => {
      if (!isUnlocked && passwordRequired(cmos, entersSetup)) setPhase({ kind: 'password', buffer: '', attempts: 0 });
      else if (entersSetup) onComplete('bios-setup');
      else onComplete('boot', menu);
    },
    [cmos, entersSetup, menu, onComplete]
  );

  useEffect(() => {
    if (phase.kind !== 'post' || !isPostDone) return;
    const timer = setTimeout(() => finish(false), 1000);
    return () => clearTimeout(timer);
  }, [phase.kind, isPostDone, finish]);

  const skipMemory = () => {
    setLineCount((count) => Math.max(count, MEMORY_LINE + 1));
    setMemory(TOTAL_MEMORY);
  };
  const skip = () => {
    skipMemory();
    setLineCount(POST_LINES.length);
    finish(false);
  };
  const restart = () => {
    setLineCount(0);
    setMemory(0);
    setEntersSetup(false);
    setMenu(null);
    setPhase({ kind: 'post' });
  };

  const handlePasswordKey = (current: Extract<Phase, { kind: 'password' }>, key: string) => {
    const { buffer, attempts } = current;
    if (key === 'Backspace') {
      setPhase({ ...current, buffer: buffer.slice(0, -1) });
    } else if (key.length === 1) {
      setPhase({ ...current, buffer: (buffer + key).slice(0, MAX_PASSWORD_LENGTH) });
    } else if (key === 'Enter' && isPasswordValid(cmos, buffer)) {
      finish(true);
    } else if (key === 'Enter' && attempts + 1 >= MAX_ATTEMPTS) {
      // Mot de passe oublié : on fait ce que tout le monde faisait, le cavalier.
      setCmos(clearCmos());
      tried('bios-mot-de-passe-oublie');
      setPhase({ kind: 'cleared' });
    } else if (key === 'Enter') {
      setPhase({ kind: 'password', buffer: '', attempts: attempts + 1 });
    }
  };

  /** Retourne faux pour une touche sans effet. */
  const handleKey = (key: string): boolean => {
    if (phase.kind === 'password') {
      handlePasswordKey(phase, key);
      return true;
    }
    if (phase.kind !== 'post') {
      if (key !== 'Enter' && key !== ' ') return false;
      restart();
      return true;
    }
    if (SETUP_KEYS.includes(key)) setEntersSetup(true);
    else if (key === 'F12') setMenu('device');
    else if (key === 'F8') setMenu('advanced');
    else if (key === 'Escape') skipMemory();
    else if (key === 'Enter' || key === ' ') skip();
    else return false;
    return true;
  };
  const latestHandleKey = useRef(handleKey);
  latestHandleKey.current = handleKey;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (latestHandleKey.current(event.key)) event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.font = FONT;
    ctx.textBaseline = 'top';

    /** Texte dont les passages entre * sont blancs. */
    const write = (text: string, x: number, y: number) => {
      let left = x;
      text.split('*').forEach((piece, index) => {
        ctx.fillStyle = index % 2 === 1 ? WHITE : GREY;
        ctx.fillText(piece, left, y);
        left += ctx.measureText(piece).width;
      });
    };

    if (phase.kind === 'cleared') {
      write('CMOS checksum error - Defaults loaded', 20, 20);
      write('The password has been cleared. Press *ENTER* to restart.', 20, 56);
      return;
    }

    if (images.award.complete) ctx.drawImage(images.award, 20, 22, 21, 29);
    if (images.energy.complete) ctx.drawImage(images.energy, WIDTH - 133 - 20, 20, 133, 84);
    write('Phoenix - AwardBIOS v6.00PG, An Energy Star Ally', 44, 20);
    write('Copyright (C) 1984-2005 Phoenix Technologies, LTD', 44, 38);
    POST_LINES.slice(0, lineCount).forEach((line, index) => {
      write(index === MEMORY_LINE ? memoryText(memory) : line, 20, 94 + index * 18);
    });
    if (!entersSetup) write(menu === 'device' ? '*Entering Boot Menu...*' : 'Press *F12* to select boot device', 20, HEIGHT - 74);
    write(
      entersSetup ? '*Entering SETUP...*' : 'Press *DEL* to enter SETUP, *ESC* to skip memory test, *ENTER* to skip all',
      20,
      HEIGHT - 56
    );
    write('08/25/2005-NF-CK804-A8NSLI-P-00', 20, HEIGHT - 38);

    if (phase.kind === 'password') {
      ctx.fillStyle = '#0000AA';
      ctx.fillRect(250, 260, 300, 70);
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 2;
      ctx.strokeRect(254, 264, 292, 62);
      write(`*${phase.attempts > 0 ? 'Invalid Password, Try Again' : 'Enter Password:'}*`, 276, 276);
      ctx.fillStyle = WHITE;
      ctx.fillText(`${'*'.repeat(phase.buffer.length)}_`, 276, 300);
    }
  }, [images, lineCount, memory, entersSetup, menu, phase]);

  useEffect(() => {
    draw();
    void document.fonts?.ready.then(draw);
    Object.values(images).forEach((image) => image.addEventListener('load', draw));
    return () => Object.values(images).forEach((image) => image.removeEventListener('load', draw));
  }, [draw, images]);

  return (
    <div className={styles.screen}>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="BIOS"
        onClick={() => {
          if (phase.kind === 'post') skip();
          else if (phase.kind !== 'password') restart();
        }}
      />
      {phase.kind === 'post' && !entersSetup && (
        <button type="button" className={styles.setupButton} title={t('enterSetup')} aria-label={t('enterSetup')} onClick={() => setEntersSetup(true)} />
      )}
    </div>
  );
};

export default BiosScreenCanvas;
