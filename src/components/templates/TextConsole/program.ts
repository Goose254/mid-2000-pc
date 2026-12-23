/** Ce qu'affiche une commande d'une console hors de Windows. */
export interface ConsoleReply {
  text?: string;
  /** Suite du texte, écrite peu à peu. */
  timed?: { text: string; delay: number }[];
  /** Question ; la ligne suivante y répond. */
  ask?: ConsoleQuestion;
  clear?: boolean;
  /** S'arrête à chaque écran plein. */
  pages?: boolean;
  /** Fin du programme : l'ordinateur redémarre. */
  exit?: boolean;
}

export interface ConsoleQuestion {
  question: string;
  /** Mot de passe : des étoiles s'affichent. */
  isSecret?: boolean;
  /** Une seule touche répond, sans attendre Entrée. */
  isAnyKey?: boolean;
  answer: (reply: string) => ConsoleReply;
}

export interface ConsoleProgram {
  readonly prompt: string;
  /** Texte affiché quand une page est pleine. */
  readonly more: string;
  /** Vrai si toute touche passe à la page suivante ; sinon Entrée, Espace et Échap. */
  readonly isAnyKeyMore?: boolean;
  start: () => ConsoleReply;
  run: (line: string) => ConsoleReply;
}

/** Lignes d'un fichier de commandes : une question suspend la suite. */
export const runLines = (lines: string[], run: (line: string) => ConsoleReply): ConsoleReply => {
  const texts: string[] = [];
  let clear = false;
  for (const [index, line] of lines.entries()) {
    const reply = run(line);
    if (reply.clear) {
      clear = true;
      texts.length = 0;
    }
    if (reply.text !== undefined) texts.push(reply.text);
    const { ask } = reply;
    if (ask) {
      const suspend = (question: ConsoleQuestion): ConsoleQuestion => ({ ...question, answer: (typed) => resume(question.answer(typed)) });
      const resume = (answered: ConsoleReply): ConsoleReply => {
        if (answered.ask) return { ...answered, ask: suspend(answered.ask) };
        const rest = runLines(lines.slice(index + 1), run);
        return { ...rest, text: [answered.text, rest.text].filter((text) => text !== undefined).join('\n') || undefined };
      };
      return { clear, text: texts.join('\n') || undefined, ask: suspend(ask) };
    }
    if (reply.exit) return { ...reply, clear, text: texts.join('\n') };
  }
  return { clear, text: texts.length > 0 ? texts.join('\n') : undefined };
};
