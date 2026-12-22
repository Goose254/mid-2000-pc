/** Mise en forme du rapport de « Enregistrer toutes les informations ». */
export interface Section {
  title: string;
  /** Nom de l'élément XML. */
  tag: string;
  /** Un tableau « étiquette, valeur » par objet décrit. */
  items: [label: string, value: string][][];
}

const rule = (title: string) => '-'.repeat(title.length);

/** Texte : étiquettes alignées à droite, une section après l'autre, comme l'écrit dxdiag. */
export const toText = (sections: Section[]): string =>
  sections
    .map(({ title, items }) => {
      const width = Math.max(0, ...items.flat().map(([label]) => label.length));
      // Une remarque sur plusieurs lignes reste sous la première.
      const line = ([label, value]: [string, string]) => `${label.padStart(width)}: ${value.split('\n').join(`\r\n${' '.repeat(width + 2)}`)}`;
      return [rule(title), title, rule(title), items.map((item) => item.map(line).join('\r\n')).join('\r\n\r\n')].join('\r\n');
    })
    .join('\r\n\r\n') + '\r\n';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tagOf = (label: string) => label.replace(/[^A-Za-z0-9]/g, '').replace(/^(?=\d)/, '_') || 'Item';

export const toXml = (sections: Section[]): string => {
  const lines = sections.flatMap(({ tag, items }) => [
    `\t<${tag}>`,
    ...items.flatMap((item) => ['\t\t<Item>', ...item.map(([label, value]) => `\t\t\t<${tagOf(label)}>${escape(value)}</${tagOf(label)}>`), '\t\t</Item>']),
    `\t</${tag}>`,
  ]);
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<DxDiag>', ...lines, '</DxDiag>', ''].join('\r\n');
};
