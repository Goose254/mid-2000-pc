/** Ce que répondent les amis de Windows Messenger : un mot-clé reconnu, sinon une banalité. */
import type { Friend } from '@/common/stores/contactsStore';

const fold = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Le premier motif trouvé l'emporte. */
const TOPICS: [string, RegExp][] = [
  ['bye', /\b(bye|a\+|@\+|@\+\+|au revoir|a plus|a plus tard|ciao|see (you|ya)|cya|bonne nuit|good night)(\s|$|!)|\ba demain\b/],
  ['how', /\b(ca va|sa va|cv|quoi de neuf|how are (you|u)|what'?s up|sup)\b/],
  ['greeting', /^(salut|coucou|cc|slt|bonjour|bonsoir|hello|hi|hey|yo|kikou|wesh)\b/],
  ['game', /\b(jeu|jeux|jouer|demineur|solitaire|spider|game|games|play|minesweeper)\b/],
  ['computer', /\b(ordi|ordinateur|pc|windows|bug|virus|ecran bleu|defrag\w*|computer|blue screen|crash)\b/],
  ['laugh', /\b(lol|mdr|ptdr|xptdr|haha|hihi|rofl)\b|:-?d\b/],
  ['question', /\?\s*$/],
];

/** Clé de la réponse à un message ; `count` fait tourner les banalités. */
export const topicOf = (text: string, count: number): string => {
  const folded = fold(text);
  return TOPICS.find(([, pattern]) => pattern.test(folded))?.[0] ?? `chat${(count % 4) + 1}`;
};

/** Temps de lecture, puis de frappe : Mamie Josette cherche ses touches. */
export const delaysOf = (friend: Friend, reply: string): { read: number; type: number } => {
  const perLetter = friend === 'josette' ? 130 : friend === 'julien' ? 60 : 45;
  return { read: 900, type: Math.min(7000, 600 + reply.length * perLetter) };
};

/** Émoticônes et leurs codes, dans l'ordre de `assets/emoticons.png`. */
export const EMOTICONS = {
  smile: [':)', ':-)'],
  grin: [':D', ':-D', ':d', ':-d'],
  wink: [';)', ';-)'],
  surprised: [':O', ':-O', ':o', ':-o'],
  tongue: [':P', ':-P', ':p', ':-p'],
  cool: ['(H)', '(h)'],
  angry: [':@', ':-@'],
  embarrassed: [':$', ':-$'],
  confused: [':S', ':-S', ':s', ':-s'],
  sad: [':(', ':-('],
  crying: [":'("],
  disappointed: [':|', ':-|'],
  devil: ['(6)'],
  angel: ['(A)', '(a)'],
  heart: ['(L)', '(l)'],
  brokenHeart: ['(U)', '(u)'],
  messenger: ['(M)', '(m)'],
  cat: ['(@)'],
  dog: ['(&)'],
  moon: ['(S)', '(s)'],
  star: ['(*)'],
  film: ['(~)'],
  note: ['(8)'],
  mail: ['(E)', '(e)'],
  rose: ['(F)', '(f)'],
  wiltedRose: ['(W)', '(w)'],
  clock: ['(O)', '(o)'],
  kiss: ['(K)', '(k)'],
  gift: ['(G)', '(g)'],
  cake: ['(^)'],
  camera: ['(P)', '(p)'],
  idea: ['(I)', '(i)'],
  coffee: ['(C)', '(c)'],
  phone: ['(T)', '(t)'],
  hugLeft: ['({)'],
  hugRight: ['(})'],
  beer: ['(B)', '(b)'],
  cocktail: ['(D)', '(d)'],
  boy: ['(Z)', '(z)'],
  girl: ['(X)', '(x)'],
  yes: ['(Y)', '(y)'],
  no: ['(N)', '(n)'],
  bat: [':[', ':-['],
  question: ['(?)'],
  handcuffs: ['(%)'],
  sun: ['(#)'],
  rainbow: ['(R)', '(r)'],
} as const;
export type Emoticon = keyof typeof EMOTICONS;

const CODES = Object.entries(EMOTICONS).flatMap(([name, codes]) => codes.map((code) => [code, name as Emoticon] as const));
const PATTERN = new RegExp(`(${CODES.map(([code]) => code.replace(/[()[\]{}*?|^$]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})`, 'g');

/** Découpe un message en textes et émoticônes. Une adresse Web n'en contient pas. */
export const parseMessage = (text: string): (string | { emoticon: Emoticon; code: string })[] =>
  text
    .split(PATTERN)
    .filter(Boolean)
    .map((part) => {
      const emoticon = CODES.find(([code]) => code === part)?.[1];
      return emoticon ? { emoticon, code: part } : part;
    });
