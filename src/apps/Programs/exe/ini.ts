/** Réglages d'un programme, dans un vrai fichier `.ini` posé à côté de lui. */
export const parseIni = (text: string): Record<string, string> =>
  Object.fromEntries(
    text
      .split(/\r?\n/)
      .map((line) => /^([^[;=][^=]*)=(.*)$/.exec(line))
      .filter((match) => match !== null)
      .map(([, key, value]) => [key.trim(), value])
  );

export const formatIni = (section: string, values: Record<string, string>): string =>
  [`[${section}]`, ...Object.entries(values).map(([key, value]) => `${key}=${value.replace(/[\r\n]+/g, ' ')}`), ''].join('\r\n');
