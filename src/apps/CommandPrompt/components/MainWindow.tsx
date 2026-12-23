import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './prompt.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { getParentPath } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useResumeArgs } from '@/common/utils/useResumeArgs';
import type { CommandPromptLaunchArgs } from '../main';
import { CommandResult, Shell, TimedText } from '../shell';

/** Lignes gardées en mémoire, comme le tampon d'écran d'une console. */
const MAX_LINES = 600;

/** Fenêtre de console. */
export const CommandPromptMainWindow: React.FC<SingleWindowProps<CommandPromptLaunchArgs>> = ({ windowId, args }) => {
  const { t: tCommon } = useTranslation();
  const [shell] = useState(() => new Shell(args?.cwd ?? (args?.path && getParentPath(args.path))));
  const [output, setOutput] = useState(() => args?.output ?? (args?.path ? '' : Shell.banner()));
  const [line, setLine] = useState('');
  const [caret, setCaret] = useState(0);
  const [question, setQuestion] = useState<CommandResult['ask'] | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLLabelElement>(null);
  const historyRef = useRef<{ lines: string[]; index: number }>({ lines: [], index: 0 });
  const completionRef = useRef<{ choices: string[]; index: number; shown: string }>({ choices: [], index: 0, shown: '' });
  const timerRef = useRef(0);

  // Un fichier de commandes ne recommence pas : sa console reste, avec ce qu'il a écrit.
  useResumeArgs(windowId, () => ({ cwd: shell.cwd, output }) satisfies CommandPromptLaunchArgs);

  const name = tCommon('apps.commandPrompt');
  const title = shell.title === null ? name : `${name} - ${shell.title}`;
  useEffect(() => useWindowsStore.getState().updateWindow(windowId, { title }), [windowId, title]);

  const isActive = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isActive));
  useEffect(() => {
    if (isActive) inputRef.current?.focus({ preventScroll: true });
  }, [isActive, isBusy]);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useLayoutEffect(() => {
    const screen = screenRef.current;
    const prompt = promptRef.current;
    if (!screen || !prompt) return;
    // La dernière ligne reste visible ; sous elle s'étend le reste, vide, du tampon.
    const bottom = prompt.offsetTop + prompt.offsetHeight - screen.clientHeight;
    screen.scrollTop = Math.max(0, bottom);
  }, [output, line]);

  const print = (text: string) => setOutput((current) => `${current}\n${text}`.split('\n').slice(-MAX_LINES).join('\n'));

  /** Fin d'une commande : un fichier lancé depuis le Bureau emporte sa fenêtre. */
  const finish = () => {
    if (args?.path) useWindowsStore.getState().requestCloseWindow(windowId);
    else print('');
  };

  const printLater = ([next, ...others]: TimedText[]) => {
    if (!next) {
      setIsBusy(false);
      finish();
      return;
    }
    setIsBusy(true);
    timerRef.current = window.setTimeout(() => {
      print(next.text);
      printLater(others);
    }, next.delay);
  };

  const show = (result: CommandResult) => {
    if (result.exit) {
      useWindowsStore.getState().requestCloseWindow(windowId);
      return;
    }
    if (result.clear) setOutput('');
    if (result.text) print(result.text);
    setQuestion(result.ask ?? null);
    if (result.timed) printLater(result.timed);
    else if (!result.ask && (args?.path || !result.clear)) finish();
  };

  const hasStartedRef = useRef(false);
  useEffect(() => {
    if (!args?.path || hasStartedRef.current) return;
    hasStartedRef.current = true;
    show(shell.run(`"${args.path}"`));
  });

  const submit = () => {
    const typed = line;
    print((question ? question.question : shell.prompt) + typed);
    setLine('');
    if (question) {
      show(question.answer(typed));
      return;
    }
    if (typed.trim() !== '') {
      const history = historyRef.current;
      if (history.lines[history.lines.length - 1] !== typed) history.lines.push(typed);
      history.index = history.lines.length;
    }
    show(shell.run(typed));
  };

  const recall = (offset: number) => {
    const history = historyRef.current;
    history.index = Math.min(history.lines.length, Math.max(0, history.index + offset));
    setLine(history.lines[history.index] ?? '');
  };

  const complete = (offset: number) => {
    const completion = completionRef.current;
    if (completion.shown !== line || completion.choices.length === 0) {
      completion.choices = shell.complete(line);
      completion.index = offset > 0 ? -1 : 0;
    }
    const { choices } = completion;
    if (choices.length === 0) return;
    completion.index = (completion.index + offset + choices.length) % choices.length;
    completion.shown = choices[completion.index];
    setLine(completion.shown);
  };

  const interrupt = () => {
    window.clearTimeout(timerRef.current);
    setIsBusy(false);
    print(isBusy ? '^C\n' : `${question?.question ?? shell.prompt}${line}^C\n`);
    setQuestion(null);
    setLine('');
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const hasTextSelected = window.getSelection()?.toString() !== '';
    if (event.ctrlKey && event.key.toLowerCase() === 'c' && !hasTextSelected) {
      event.preventDefault();
      interrupt();
      return;
    }
    if (isBusy) return;
    if (question?.isAnyKey && !['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
      event.preventDefault();
      submit();
      return;
    }
    const action = {
      Enter: submit,
      ArrowUp: () => recall(-1),
      ArrowDown: () => recall(1),
      Tab: () => complete(event.shiftKey ? -1 : 1),
      Escape: () => setLine(''),
    }[event.key];
    if (!action || event.nativeEvent.isComposing) return;
    event.preventDefault();
    action();
  };

  const colors = { background: shell.background, color: shell.foreground };

  return (
    <div
      ref={screenRef}
      className={styles.screen}
      style={colors}
      onKeyDown={handleKeyDown}
      onMouseUp={() => {
        // Un clic rend la main au clavier, sauf si l'on vient de sélectionner du texte.
        if (window.getSelection()?.toString() === '') inputRef.current?.focus({ preventScroll: true });
      }}
    >
      <div className={styles.buffer}>
      <pre role="log">{`${output}\n`}</pre>
      <label ref={promptRef} className={`${styles.line} ${isBusy ? styles.busy : ''}`}>
        <span>{question ? question.question : shell.prompt}</span>
        <input
          ref={inputRef}
          value={line}
          readOnly={isBusy}
          aria-label={name}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          style={{ color: shell.foreground }}
          onSelect={({ currentTarget }) => setCaret(currentTarget.selectionStart ?? line.length)}
          onChange={(event) => setLine(event.target.value)}
        />
        {/* Huit pixels par caractère : la console n'a qu'une chasse. */}
        <i style={{ left: ((question ? question.question : shell.prompt).length + Math.min(caret, line.length)) * 8 }} />
      </label>
      </div>
    </div>
  );
};
