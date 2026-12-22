/**
 * Dernière étape des polices en pixels, après build.py : node tools/pixel-fonts/sharpen.mjs
 *
 * - Netteté : Edge et Chrome adoucissent même les formes calées sur les pixels, sauf celles d'une
 *   police en couleurs, qu'ils remplissent telles quelles. Chaque lettre reçoit donc une « couche »
 *   (tables COLR et CPAL) : elle-même, de la couleur du texte.
 * - Accents plus larges que leur lettre (î, ï…) : ils mordaient sur la lettre d'avant.
 *
 * Sans dépendance : Node sait lire et écrire le Brotli des fichiers WOFF2.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';

const FONTS = new URL('../../src/assets/fonts/', import.meta.url);
const KNOWN_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH',
  'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ',
];
const HEADER = 48;

const readBase128 = (data, at) => {
  let value = 0;
  for (let i = at; ; i += 1) {
    value = value * 128 + (data[i] & 0x7f);
    if (data[i] < 0x80) return [value, i + 1];
  }
};
const base128 = (value) => {
  const bytes = [value % 128];
  for (let rest = Math.floor(value / 128); rest > 0; rest = Math.floor(rest / 128)) bytes.unshift((rest % 128) | 0x80);
  return Buffer.from(bytes);
};

/** Tables d'un WOFF2, dans l'ordre ; `glyf` et `loca` gardent leur forme compacte. */
const read = (file) => {
  const data = readFileSync(file);
  const tables = [];
  let at = HEADER;
  for (let i = 0; i < data.readUInt16BE(12); i += 1) {
    const flags = data[at];
    let tag = KNOWN_TAGS[flags & 0x3f];
    at += 1;
    if (!tag) {
      tag = data.toString('latin1', at, at + 4);
      at += 4;
    }
    const version = flags >> 6;
    let original;
    let length;
    [original, at] = readBase128(data, at);
    const isTransformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    if (isTransformed) [length, at] = readBase128(data, at);
    tables.push({ tag, version, original, isTransformed, length: length ?? original });
  }
  const body = brotliDecompressSync(data.subarray(at, at + data.readUInt32BE(20)));
  let offset = 0;
  for (const table of tables) {
    table.data = Buffer.from(body.subarray(offset, offset + table.length));
    offset += table.length;
  }
  return { header: Buffer.from(data.subarray(0, HEADER)), tables };
};

const write = (file, { header, tables }) => {
  const directory = tables.flatMap(({ tag, version, original, isTransformed, data }) => {
    const size = isTransformed ? [base128(original), base128(data.length)] : [base128(data.length)];
    return [Buffer.from([KNOWN_TAGS.indexOf(tag) | (version << 6)]), ...size];
  });
  const body = brotliCompressSync(Buffer.concat(tables.map(({ data }) => data)), { params: { [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_QUALITY]: 11 } });
  const length = HEADER + directory.reduce((sum, part) => sum + part.length, 0) + body.length;
  const padding = Buffer.alloc((4 - (length % 4)) % 4);
  const plain = (size) => Math.ceil(size / 4) * 4;
  header.writeUInt32BE(length + padding.length, 8);
  header.writeUInt16BE(tables.length, 12);
  header.writeUInt32BE(12 + 16 * tables.length + tables.reduce((sum, table) => sum + plain(table.isTransformed ? table.original : table.data.length), 0), 16);
  header.writeUInt32BE(body.length, 20);
  writeFileSync(file, Buffer.concat([header, ...directory, body, padding]));
  return length + padding.length;
};

/** COLR version 0 : la lettre n° i a pour seule couche elle-même, de la couleur du texte (0xFFFF). */
const colorLayers = (count) => {
  const data = Buffer.alloc(14 + count * 10);
  data.writeUInt16BE(count, 2);
  data.writeUInt32BE(14, 4);
  data.writeUInt32BE(14 + count * 6, 8);
  data.writeUInt16BE(count, 12);
  for (let glyph = 0; glyph < count; glyph += 1) {
    data.writeUInt16BE(glyph, 14 + glyph * 6);
    data.writeUInt16BE(glyph, 16 + glyph * 6);
    data.writeUInt16BE(1, 18 + glyph * 6);
    data.writeUInt16BE(glyph, 14 + count * 6 + glyph * 4);
    data.writeUInt16BE(0xffff, 16 + count * 6 + glyph * 4);
  }
  return data;
};
/** Une palette d'une couleur, inutilisée mais obligatoire. */
const PALETTE = Buffer.from([0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 14, 0, 0, 0, 0, 0, 255]);

/** Numéro du dessin d'un caractère (sous-table cmap au format 4). */
const glyphOf = (cmap, code) => {
  const starts = Array.from({ length: cmap.readUInt16BE(2) }, (_, i) => cmap.readUInt32BE(8 + i * 8));
  const at = starts.find((start) => cmap.readUInt16BE(start) === 4);
  const segments = cmap.readUInt16BE(at + 6);
  for (let i = 0; i < segments; i += 2) {
    if (code > cmap.readUInt16BE(at + 14 + i)) continue;
    const first = cmap.readUInt16BE(at + 16 + segments + i);
    if (code < first) return 0;
    const range = at + 16 + segments * 3 + i;
    const offset = cmap.readUInt16BE(range);
    return offset ? cmap.readUInt16BE(range + offset + (code - first) * 2) : (code + cmap.readInt16BE(at + 16 + segments * 2 + i)) & 0xffff;
  }
  return 0;
};

/** Élargit la case des i accentués dont le dessin commence avant elle. */
const widen = (tables) => {
  const table = (tag) => tables.find((other) => other.tag === tag).data;
  const metrics = table('hmtx');
  return [...'ìîïĩīĭ'].filter((letter) => {
    const glyph = glyphOf(table('cmap'), letter.codePointAt(0));
    // Au-delà, les lettres partagent une seule largeur : police à chasse fixe.
    if (glyph === 0 || glyph >= table('hhea').readUInt16BE(34)) return false;
    const at = glyph * 4;
    const left = metrics.readInt16BE(at + 2);
    if (left >= 0) return false;
    metrics.writeUInt16BE(metrics.readUInt16BE(at) - left, at);
    metrics.writeInt16BE(0, at + 2);
    return true;
  });
};

for (const name of readdirSync(FONTS).filter((file) => /^xp-.*\.woff2$/.test(file))) {
  const file = new URL(name, FONTS);
  const font = read(file);
  const widened = widen(font.tables);
  font.tables = font.tables.filter(({ tag }) => tag !== 'COLR' && tag !== 'CPAL');
  const glyphs = font.tables.find(({ tag }) => tag === 'maxp').data.readUInt16BE(4);
  font.tables.push({ tag: 'COLR', version: 0, data: colorLayers(glyphs) }, { tag: 'CPAL', version: 0, data: PALETTE });
  console.log(name, `${glyphs} lettres, élargies : ${widened.join(' ') || 'aucune'}, ${write(file, font)} octets`);
}
