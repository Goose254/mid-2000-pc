/** Adresse de la page perso : elle suit le nom de l'utilisateur, comme chez les hébergeurs de l'époque. */
import { useUsersStore } from '@/common/stores/usersStore';
import { readStored } from '@/common/utils/storage';

export const HOME_PAGE_HOST = 'membres.toile2000.pc';
/** Déjà pris. */
const TAKEN = ['kevin'];

const slugOf = (name: string): string => {
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug === '' ? 'moi' : TAKEN.includes(slug) ? `${slug}2` : slug;
};

export const currentUserName = (): string => {
  const { users, currentUserId } = useUsersStore.getState();
  return (users.find(({ id }) => id === currentUserId) ?? users[0])?.name ?? '';
};

export const homePagePath = (): string => `/${slugOf(currentUserName())}/`;
export const homePageUrl = (): string => `http://${HOME_PAGE_HOST}${homePagePath()}`;

/** Un message ou une lettre qui donne l'adresse de la page. */
export const mentionsHomePage = (text: string): boolean => text.toLowerCase().includes(`${HOME_PAGE_HOST}${homePagePath()}`.slice(0, -1));

export const HOME_PAGE_KEY = 'mid-2000-pc-home-page-v1';

/** Ce que la dernière sauvegarde dit de la page, sans charger le jeu. */
export const savedHomePage = (): { title: string | null; visits: number; allTime: number; adds: Record<string, number> } | null => {
  const saved = readStored(HOME_PAGE_KEY) as { title?: unknown; visits?: unknown; allTime?: unknown; adds?: unknown } | null;
  if (typeof saved?.visits !== 'number' || !Number.isFinite(saved.visits)) return null;
  return {
    title: typeof saved.title === 'string' ? saved.title : null,
    visits: saved.visits,
    allTime: typeof saved.allTime === 'number' && Number.isFinite(saved.allTime) ? saved.allTime : saved.visits,
    adds: typeof saved.adds === 'object' && saved.adds !== null ? (saved.adds as Record<string, number>) : {},
  };
};
