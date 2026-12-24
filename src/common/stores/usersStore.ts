import { create } from 'zustand';
import i18n from '@/i18n';
import { tried } from '@/common/tips/triedStore';
import { machineStorage } from '../network/machine';
import { AVATARS, DEFAULT_AVATAR_ID } from '../utils/avatars';

/**
 * Store des comptes utilisateurs, persisté dans le localStorage.
 *
 * Le projet n'a pas de helper de persistance dédié : on suit donc la même
 * approche que `Desktop.tsx` (lecture/écriture manuelles encapsulées dans des
 * try/catch tolérants au mode privé / quota dépassé).
 */
const USERS_STORAGE_KEY = 'mid-2000-pc-users-v1';

export interface UserAccount {
  id: string;
  name: string;
  /** Identifiant d'avatar dans le catalogue `common/utils/avatars` */
  avatar: string;
  isAdmin?: boolean;
  /** Mot de passe cosmétique (pas de vraie sécurité) : présence = compte protégé. */
  password?: string;
  /** Phrase aidant à se rappeler le mot de passe, visible à l'ouverture de session. */
  passwordHint?: string;
}

interface PersistedUsers {
  users: UserAccount[];
}

const generateUserId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
};

const createDefaultUsers = (): UserAccount[] => [
  {
    id: generateUserId(),
    name: i18n.t('defaultUser'),
    avatar: DEFAULT_AVATAR_ID,
    isAdmin: true,
  },
];

const isUserAccount = (value: unknown): value is UserAccount =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as UserAccount).id === 'string' &&
  typeof (value as UserAccount).name === 'string' &&
  typeof (value as UserAccount).avatar === 'string';

const loadUsers = (): UserAccount[] => {
  if (typeof window === 'undefined') {
    return createDefaultUsers();
  }

  try {
    const raw = machineStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      return createDefaultUsers();
    }

    const parsed = JSON.parse(raw) as PersistedUsers;
    if (!parsed || !Array.isArray(parsed.users)) {
      return createDefaultUsers();
    }

    const users = parsed.users.filter(isUserAccount);
    return users.length > 0 ? users : createDefaultUsers();
  } catch {
    return createDefaultUsers();
  }
};

const saveUsers = (users: UserAccount[]): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    machineStorage.setItem(USERS_STORAGE_KEY, JSON.stringify({ users } satisfies PersistedUsers));
  } catch {
    // Ignore silencieusement les erreurs de stockage (mode privé / quota).
  }
};

/** Ce compte est-il le seul administrateur ? Il ne peut alors être ni supprimé, ni limité. */
export const isLastAdmin = (users: UserAccount[], id: string): boolean =>
  users.every((user) => user.id === id || !user.isAdmin);

/** Raison pour laquelle un nom de compte est refusé. */
export type UserNameError = 'empty' | 'invalid' | 'exists';

/** Vérifie un nom de compte ; `exceptId` est le compte que l'on renomme. */
export const validateUserName = (users: UserAccount[], name: string, exceptId?: string): UserNameError | null => {
  const trimmed = name.trim();
  if (trimmed === '') return 'empty';
  if (/["/\\[\]:;|=,+*?<>@]/.test(trimmed) || /^\.+$/.test(trimmed)) return 'invalid';
  const isTaken = users.some((user) => user.id !== exceptId && user.name.toLowerCase() === trimmed.toLowerCase());
  return isTaken ? 'exists' : null;
};

export interface UsersState {
  users: UserAccount[];
  /** Compte actuellement connecté (null quand la session est fermée). */
  currentUserId: string | null;

  login: (id: string) => void;
  logout: () => void;

  addUser: (name: string, avatar?: string, isAdmin?: boolean) => void;
  renameUser: (id: string, name: string) => void;
  removeUser: (id: string) => void;
  /** Premier démarrage : les comptes d'un Windows neuf, tous administrateurs. */
  replaceUsers: (names: string[]) => void;
  setAvatar: (id: string, avatar: string) => void;
  setAccountType: (id: string, isAdmin: boolean) => void;
  /** Mot de passe cosmétique : chaîne vide = suppression du mot de passe. */
  setPassword: (id: string, password: string, hint?: string) => void;
}

export const useUsersStore = create<UsersState>((set, get) => {
  const initialUsers = loadUsers();
  saveUsers(initialUsers);

  return {
    users: initialUsers,
    currentUserId: null,

    login: (id) => {
      const exists = get().users.some((user) => user.id === id);
      if (exists) {
        set({ currentUserId: id });
      }
    },

    logout: () => set({ currentUserId: null }),

    addUser: (name, avatar = DEFAULT_AVATAR_ID, isAdmin = false) => {
      const trimmedName = name.trim();
      if (!trimmedName) return;

      const newUser: UserAccount = {
        id: generateUserId(),
        name: trimmedName,
        avatar,
        isAdmin,
      };

      set((state) => {
        const users = [...state.users, newUser];
        saveUsers(users);
        return { users };
      });
    },

    renameUser: (id, name) => {
      const trimmedName = name.trim();
      if (!trimmedName) return;

      set((state) => {
        const users = state.users.map((user) =>
          user.id === id ? { ...user, name: trimmedName } : user
        );
        saveUsers(users);
        return { users };
      });
    },

    replaceUsers: (names) => {
      const users = names
        .map((name) => name.trim())
        .filter((name) => name !== '')
        .sort((first, second) => first.localeCompare(second))
        .map((name, index): UserAccount => ({ id: generateUserId(), name, avatar: AVATARS[index % AVATARS.length].id, isAdmin: true }));
      if (users.length === 0) return;
      saveUsers(users);
      set({ users, currentUserId: null });
    },

    removeUser: (id) => {
      set((state) => {
        // Il reste toujours un administrateur, donc un compte.
        if (isLastAdmin(state.users, id)) {
          return state;
        }

        const users = state.users.filter((user) => user.id !== id);
        saveUsers(users);

        return {
          users,
          currentUserId: state.currentUserId === id ? null : state.currentUserId,
        };
      });
    },

    setAvatar: (id, avatar) => {
      set((state) => {
        const users = state.users.map((user) =>
          user.id === id ? { ...user, avatar } : user
        );
        saveUsers(users);
        return { users };
      });
    },

    setAccountType: (id, isAdmin) => {
      set((state) => {
        // On empêche de rétrograder le dernier administrateur en compte limité.
        if (!isAdmin && isLastAdmin(state.users, id)) return state;

        const users = state.users.map((user) =>
          user.id === id ? { ...user, isAdmin } : user
        );
        saveUsers(users);
        return { users };
      });
    },

    setPassword: (id, password, hint = '') => {
      if (password && hint.trim()) tried('mot-de-passe-indication');
      set((state) => {
        const users = state.users.map((user) =>
          user.id === id ? { ...user, password: password || undefined, passwordHint: (password && hint.trim()) || undefined } : user
        );
        saveUsers(users);
        return { users };
      });
    },
  };
});

/** Hook réactif renvoyant le compte connecté (ou null). */
export const useCurrentUser = (): UserAccount | null =>
  useUsersStore((state) => state.users.find((user) => user.id === state.currentUserId) ?? null);
