/** Contacts en texte séparé par des points-virgules ou des virgules, pour les échanger avec un tableur. */
import type { Contact } from '@/common/stores/contactsStore';

type Field = Exclude<keyof Contact, 'id'>;
const FIELDS: Field[] = ['name', 'address', 'homePhone', 'workPhone', 'notes'];

const quote = (value: string): string => (/[";,\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** `headers` : le titre de chaque colonne, dans l'ordre de `FIELDS`. */
export const writeCsv = (contacts: Contact[], headers: string[]): string =>
  [headers, ...contacts.map((contact) => FIELDS.map((field) => contact[field] ?? ''))].map((row) => row.map(quote).join(';')).join('\r\n') + '\r\n';

const parseRows = (text: string): string[][] => {
  const separator = (text.split(/\r?\n/, 1)[0].match(/;/g)?.length ?? 0) > 0 ? ';' : ',';
  const rows: string[][] = [[]];
  let cell = '';
  let isQuoted = false;
  const endCell = () => {
    rows[rows.length - 1].push(cell);
    cell = '';
  };
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (isQuoted) {
      if (character !== '"') cell += character;
      else if (text[index + 1] === '"') cell += text[++index];
      else isQuoted = false;
    } else if (character === '"') isQuoted = true;
    else if (character === separator) endCell();
    else if (character === '\n') {
      endCell();
      rows.push([]);
    } else if (character !== '\r') cell += character;
  }
  endCell();
  return rows.filter((row) => row.some((value) => value.trim() !== ''));
};

/** Contacts d'un fichier dont la première ligne nomme les colonnes ; ceux sans nom ni adresse sont laissés. */
export const readCsv = (text: string): Omit<Contact, 'id'>[] =>
  parseRows(text.replace(/^\ufeff/, ''))
    .slice(1)
    .map((row) => Object.fromEntries(FIELDS.map((field, index) => [field, row[index]?.trim() ?? ''])) as Record<Field, string>)
    .filter(({ name, address }) => name !== '' || address !== '')
    .map((contact) => ({ ...contact, name: contact.name || contact.address }));
