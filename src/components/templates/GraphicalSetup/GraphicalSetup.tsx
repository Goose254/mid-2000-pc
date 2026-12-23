import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './GraphicalSetup.module.scss';

import type { SetupMode } from '@/common/boot/install';
import Logo from '@/assets/setup/logo.png';
import Light0 from '@/assets/setup/light-0.png';
import Light1 from '@/assets/setup/light-1.png';
import Light2 from '@/assets/setup/light-2.png';
import Light3 from '@/assets/setup/light-3.png';
import StepCurrent from '@/assets/setup/step-current.png';
import StepDone from '@/assets/setup/step-done.png';
import StepTodo from '@/assets/setup/step-todo.png';
import { SetupWizard } from './SetupWizard';

/** Les 39 minutes d'origine passent en une minute. */
const MINUTES = 39;
const SECONDS: Record<SetupMode, number> = { fresh: 60, repair: 35 };
const TICK_MS = 250;
const SLIDE_SECONDS = 9;
/** Avancement où l'installation pose ses questions, puis celles du réseau. */
const QUESTIONS_AT = 0.14;
const NETWORK_AT = 0.36;

type Task = 'devices' | 'network' | 'copy' | 'startMenu' | 'components' | 'settings' | 'cleanup' | 'check';
/** Travaux, et avancement où chacun se termine. */
const TASKS: Record<SetupMode, [task: Task, end: number][]> = {
  fresh: [['devices', 0.3], ['network', 0.42], ['copy', 0.62], ['startMenu', 0.7], ['components', 0.84], ['settings', 0.93], ['cleanup', 1]],
  repair: [['devices', 0.3], ['check', 0.6], ['components', 0.8], ['settings', 0.93], ['cleanup', 1]],
};
const LIGHTS = [Light3, Light2, Light1, Light0, Light0];

interface GraphicalSetupProps {
  mode: SetupMode;
  onComplete: (mode: SetupMode) => void;
}

/** Seconde partie de l'installation : l'écran bleu ciel, ses étapes et ses questions. */
export const GraphicalSetup: React.FC<GraphicalSetupProps> = ({ mode, onComplete }) => {
  const { t } = useTranslation('GraphicalSetup');
  const [ticks, setTicks] = useState(0);
  const [asked, setAsked] = useState<'none' | 'general' | 'network'>(mode === 'repair' ? 'network' : 'none');

  const progress = Math.min(1, (ticks * TICK_MS) / 1000 / SECONDS[mode]);
  const question = asked === 'none' && progress >= QUESTIONS_AT ? 'general' : asked === 'general' && progress >= NETWORK_AT ? 'network' : null;

  useEffect(() => {
    if (question) return;
    const timer = setInterval(() => setTicks((count) => count + 1), TICK_MS);
    return () => clearInterval(timer);
  }, [question]);
  const isOver = progress >= 1;
  useEffect(() => {
    if (isOver) onComplete(mode);
    // `onComplete` change à chaque rendu du parent ; la fin n'arrive qu'une fois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOver]);

  const tasks = TASKS[mode];
  const index = Math.max(0, tasks.findIndex(([, end]) => progress < end));
  const from = index === 0 ? 0 : tasks[index - 1][1];
  const taskProgress = (progress - from) / (tasks[index][1] - from);
  const step = progress < 0.84 ? 3 : 4;
  const steps = t('steps', { returnObjects: true }) as string[];
  const slides = t('slides', { returnObjects: true }) as { title: string; text: string }[];
  const slide = Math.floor((ticks * TICK_MS) / 1000 / SLIDE_SECONDS) % slides.length;

  return (
    <div className={styles.setup} role="group" aria-label={t('label')}>
      <div className={styles.panel}>
        <img className={styles.logo} src={Logo} alt="Microsoft Windows XP" />
        <ol>
          {steps.map((label, position) => (
            <li key={label} aria-current={position === step ? 'step' : undefined}>
              <img src={position < step ? StepDone : position === step ? StepCurrent : StepTodo} alt="" />
              {label}
            </li>
          ))}
        </ol>
        <p>
          {t('remaining')}
          <strong>{t('minutes', { count: Math.max(1, Math.ceil(MINUTES * (1 - progress) * 0.85)) })}</strong>
        </p>
        <div className={styles.task}>
          {t(`task.${tasks[index][0]}`)}
          <div className={styles.bar} role="progressbar" aria-valuenow={Math.round(taskProgress * 100)}>
            <i style={{ width: `${taskProgress * 100}%` }} />
          </div>
        </div>
      </div>
      <div key={slide} className={styles.slide}>
        <h1>{slides[slide].title}</h1>
        <p>{slides[slide].text}</p>
      </div>
      <div className={styles.lights}>
        {LIGHTS.map((_, position) => (
          <img key={position} src={LIGHTS[(position - ticks + 1000 * LIGHTS.length) % LIGHTS.length]} alt="" />
        ))}
      </div>
      {question && <SetupWizard key={question} part={question} onDone={() => setAsked(question)} />}
    </div>
  );
};
