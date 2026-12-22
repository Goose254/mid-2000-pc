import React from 'react';
import styles from './Avatar.module.scss';
import { getAvatarById } from '@/common/utils/avatars';

interface AvatarProps {
  /** Identifiant de l'image (voir `common/utils/avatars`). */
  avatar: string;
  name: string;
  /** Côté de l'image, sans son cadre, en pixels. */
  size?: number;
  /** Cadre clair de la photo de compte. */
  framed?: boolean;
  className?: string;
}

/** Image d'un compte : écran d'accueil, menu Démarrer, Comptes d'utilisateurs. */
export const Avatar: React.FC<AvatarProps> = ({ avatar, name, size = 48, framed = false, className }) => (
  <div className={[styles.avatar, framed && styles.framed, className].filter(Boolean).join(' ')} style={{ width: size, height: size }}>
    <img src={getAvatarById(avatar).src} alt={name} draggable={false} />
  </div>
);
