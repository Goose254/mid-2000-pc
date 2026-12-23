import React, { useEffect, useRef, useState } from 'react';

import { KeyHandler, TextScreen } from '../TextScreen/TextScreen';
import { breakLines, COLUMNS, ROWS, TextGrid } from '../TextScreen/textGrid';
import type { ConsoleProgram, ConsoleQuestion, ConsoleReply } from './program';

/** Lignes montrées avant de s'arrêter sur « Plus ». */
const PAGE = ROWS - 1;

interface TextConsoleProps {
  program: ConsoleProgram;
  label: string;
  onExit: () => void;
}

/** Console plein écran : MS-DOS et la Console de récupération. */
export const TextConsole: React.FC<TextConsoleProps> = ({ program, label, onExit }) => {
  const [lines, setLines] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [question, setQuestion] = useState<ConsoleQuestion | null>(null);
  /** Lignes retenues tant que l'on n'a pas demandé la page suivante. */
  const [held, setHeld] = useState<{ lines: string[]; reply: ConsoleReply } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const history = useRef<{ lines: string[]; index: number }>({ lines: [], index: 0 });
  const timer = useRef(0);

  const print = (added: string[]) => setLines((current) => [...current, ...added].slice(-ROWS));

  const finish = (reply: ConsoleReply) => {
    if (reply.exit) onExit();
    else setQuestion(reply.ask ?? null);
  };

  const printLater = (reply: ConsoleReply, [next, ...others]: NonNullable<ConsoleReply['timed']>) => {
    setIsBusy(next !== undefined);
    if (!next) {
      finish(reply);
      return;
    }
    timer.current = window.setTimeout(() => {
      print(breakLines(next.text));
      printLater(reply, others);
    }, next.delay);
  };

  const show = (reply: ConsoleReply) => {
    if (reply.clear) setLines([]);
    const text = reply.text === undefined ? [] : breakLines(reply.text);
    if (reply.pages && text.length > PAGE) {
      print(text.slice(0, PAGE));
      setHeld({ lines: text.slice(PAGE), reply });
      return;
    }
    print(text);
    if (reply.timed) printLater(reply, reply.timed);
    else finish(reply);
  };

  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    show(program.start());
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** Page suivante, ligne suivante, ou abandon. */
  const release = (key: string): boolean => {
    if (!held) return false;
    const isAll = program.isAnyKeyMore || key === ' ';
    if (!isAll && !['Enter', 'Escape'].includes(key)) return false;
    const count = isAll ? PAGE : key === 'Enter' ? 1 : 0;
    print(held.lines.slice(0, count));
    const rest = held.lines.slice(count);
    if (count > 0 && rest.length > 0) setHeld({ ...held, lines: rest });
    else {
      setHeld(null);
      finish(held.reply);
    }
    return true;
  };

  const submit = (line: string) => {
    const shown = question?.isSecret ? '*'.repeat(line.length) : line;
    print(breakLines((question?.question ?? program.prompt) + shown));
    setTyped('');
    if (question) {
      setQuestion(null);
      show(question.answer(line));
      return;
    }
    if (line.trim() !== '') history.current.lines.push(line);
    history.current.index = history.current.lines.length;
    show(program.run(line));
  };

  const recall = (offset: number) => {
    const { lines: past, index } = history.current;
    history.current.index = Math.min(past.length, Math.max(0, index + offset));
    setTyped(past[history.current.index] ?? '');
  };

  const handleKey: KeyHandler = (key, event) => {
    if (event?.ctrlKey && event.altKey && key === 'Delete') onExit();
    else if (event?.ctrlKey && !event.altKey && key.toLowerCase() === 'c') {
      window.clearTimeout(timer.current);
      setIsBusy(false);
      setHeld(null);
      setQuestion(null);
      print(held || isBusy ? ['^C'] : breakLines(`${question?.question ?? program.prompt}${typed}^C`));
      setTyped('');
    } else if (event?.ctrlKey && !event.altKey) return false;
    else if (held) return release(key);
    else if (isBusy) return true;
    else if (question?.isAnyKey) submit(key.length === 1 ? key : '');
    else if (key === 'Enter') submit(typed);
    else if (key === 'Backspace' || key === 'ArrowLeft') setTyped(typed.slice(0, -1));
    else if (key === 'Escape') setTyped('');
    else if (key === 'ArrowUp' || key === 'F3') recall(-1);
    else if (key === 'ArrowDown') recall(1);
    else if (key.length === 1) setTyped(typed + key);
    else return false;
    return true;
  };

  const input = held ? '' : isBusy ? '' : question ? question.question + (question.isSecret ? '*'.repeat(typed.length) : typed) : program.prompt + typed;
  const current = breakLines(input);
  const shown = [...lines, ...current].slice(-ROWS);
  const grid = new TextGrid();
  shown.forEach((line, index) => grid.put(0, index, line));
  const last = current[current.length - 1].length;
  if (held) grid.put(0, Math.min(ROWS - 1, lines.length), program.more, program.isAnyKeyMore ? 'grey' : 'inverse', ' ');

  return <TextScreen grid={grid} label={label} onKey={handleKey} caret={held ? undefined : [Math.min(COLUMNS - 1, last), shown.length - 1]} />;
};
