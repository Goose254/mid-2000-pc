/** Fichiers `.inf` : ce qu'un pilote dit de lui-même, et du matériel qu'il fait marcher. */
export interface DriverInfo {
  provider: string;
  /** Jour de sortie, `2005-12-10`. */
  date: string;
  version: string;
}

export interface Inf extends DriverInfo {
  models: { name: string; hardwareId: string }[];
  /** Fichiers à copier, comme dans le catalogue du matériel. */
  files: string[];
  /** Fichier `.cat` qui porte la signature. */
  catalog: string | null;
}

type Sections = Record<string, [key: string, value: string][]>;

const readSections = (text: string): Sections => {
  const sections: Sections = {};
  let current: [string, string][] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/;.*$/, '').trim();
    const title = line.match(/^\[(.+)\]$/)?.[1];
    if (title) current = sections[title.toLowerCase()] ??= [];
    else if (line) {
      const [key, ...value] = line.split('=');
      current.push([key.trim(), value.join('=').trim()]);
    }
  }
  return sections;
};

/** Lit un `.inf` ; `null` s'il ne décrit aucun matériel. */
export const parseInf = (text: string): Inf | null => {
  const sections = readSections(text);
  const strings = new Map((sections.strings ?? []).map(([key, value]) => [key.toLowerCase(), value.replace(/^"(.*)"$/, '$1')]));
  const expand = (value: string) => value.replace(/%([^%]+)%/g, (whole, key: string) => strings.get(key.toLowerCase()) ?? whole);
  const version = (key: string) => expand((sections.version ?? []).find(([name]) => name.toLowerCase() === key)?.[1] ?? '');
  const [, month, day, year, number] = version('driverver').match(/^(\d\d)\/(\d\d)\/(\d{4})\s*,\s*([\d.]+)$/) ?? [];
  const models = (sections.manufacturer ?? []).flatMap(([, section]) =>
    (sections[section.toLowerCase()] ?? []).flatMap(([name, value]) => {
      const hardwareId = value.split(',')[1]?.trim();
      return hardwareId ? [{ name: expand(name), hardwareId }] : [];
    })
  );
  if (!number || models.length === 0) return null;
  return {
    provider: version('provider'),
    date: `${year}-${month}-${day}`,
    version: number,
    models,
    files: (sections.sourcedisksfiles ?? []).map(([file, folder]) => (folder === '11' ? `..\\${file}` : file)),
    catalog: version('catalogfile') || null,
  };
};

export const writeInf = ({ provider, date, version, models, files, catalog }: Inf, className: string): string => {
  const [year, month, day] = date.split('-');
  return [
    '[Version]',
    'Signature="$Windows NT$"',
    `Class=${className}`,
    'Provider=%Fabricant%',
    `DriverVer=${month}/${day}/${year},${version}`,
    ...(catalog ? [`CatalogFile=${catalog}`] : []),
    '',
    '[Manufacturer]',
    '%Fabricant%=Modeles',
    '',
    '[Modeles]',
    ...models.map(({ hardwareId }, index) => `%Modele${index + 1}%=Installation,${hardwareId}`),
    '',
    '; 11 : system32, 12 : system32\\drivers',
    '[SourceDisksFiles]',
    ...files.map((file) => (file.startsWith('..\\') ? `${file.slice(3)}=11` : `${file}=12`)),
    '',
    '[Strings]',
    `Fabricant="${provider}"`,
    ...models.map(({ name }, index) => `Modele${index + 1}="${name}"`),
    '',
  ].join('\r\n');
};

/** Empreinte que porte le `.cat` : un `.inf` retouché n'est plus signé. */
export const signatureOf = (inf: string): string => [...inf].reduce((sum, letter) => (Math.imul(sum, 33) ^ letter.charCodeAt(0)) >>> 0, 5381).toString(16).padStart(8, '0');

/** Ce pilote va-t-il à ce matériel ? L'identifiant du `.inf` peut être moins précis. */
export const fits = (inf: Inf, hardwareId: string): boolean =>
  inf.models.some((model) => {
    const wanted = model.hardwareId.toUpperCase();
    const actual = hardwareId.toUpperCase();
    return actual === wanted || actual.startsWith(`${wanted}&`);
  });

const compareVersions = (a: string, b: string): number => {
  const [left, right] = [a, b].map((version) => version.split('.').map(Number));
  const index = left.findIndex((part, position) => part !== (right[position] ?? 0));
  return index < 0 ? 0 : left[index] - (right[index] ?? 0);
};

/** Le plus récent des deux : par la date, puis par le numéro. */
export const compareDrivers = (a: DriverInfo, b: DriverInfo): number => a.date.localeCompare(b.date) || compareVersions(a.version, b.version);
