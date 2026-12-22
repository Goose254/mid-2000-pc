import React from 'react';
import styles from './search.module.scss';

/** Le chien de l'Assistant Recherche : il remue la queue, et cherche pour de bon quand on l'y envoie. */
export const SearchDog: React.FC<{ isSearching: boolean }> = ({ isSearching }) => (
  <svg viewBox="0 0 90 70" className={`${styles.dog} ${isSearching ? styles.sniffing : ''}`} aria-hidden="true">
    <ellipse cx="46" cy="65" rx="30" ry="3.5" fill="#000" opacity=".18" />
    <path className={styles.tail} d="M66 47q12-3 13-16" fill="none" stroke="#c98a35" strokeWidth="6" strokeLinecap="round" />
    <path d="M36 38q18-8 30 6 6 9 3 19H36z" fill="#e0a24a" stroke="#8a5518" />
    <path d="M58 62q-3-14 6-15 9 1 7 15z" fill="#d09038" stroke="#8a5518" />
    <path d="M36 44q-2 10-1 19h9q2-10 0-19z" fill="#f0c070" stroke="#8a5518" />
    <path d="M32 62h13q2 3-1 4H31q-3-2 1-4zM58 62h15q2 3-1 4H57q-3-2 1-4z" fill="#f7dba6" stroke="#8a5518" />
    <g className={styles.head}>
      <path d="M22 18Q32 4 47 12q10 7 6 21-4 10-15 10-14 0-18-9-2-9 2-16z" fill="#e8ac54" stroke="#8a5518" />
      <path d="M45 10q14 2 13 17-1 9-7 8-6-10-6-25z" fill="#a8661c" stroke="#6b3f0e" />
      <path d="M23 16q-9 3-9 14 1 7 6 6 3-9 3-20z" fill="#a8661c" stroke="#6b3f0e" />
      <path d="M18 34q3-9 14-8 10 1 9 9-2 8-12 8-10 0-11-9z" fill="#fbe6bd" />
      <ellipse cx="26" cy="28" rx="5" ry="3.6" fill="#222" />
      <ellipse cx="24.5" cy="27" rx="1.5" ry="1" fill="#fff" />
      <path d="M26 32v4q-4 3-7 0M26 36q5 3 9-1" fill="none" stroke="#6b3f0e" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M26 38q5 1 6 0 0 6-3 6t-3-6z" fill="#e8637a" stroke="#a83248" strokeWidth=".8" />
      <circle cx="25" cy="20" r="2.3" fill="#222" />
      <circle cx="37" cy="20" r="2.3" fill="#222" />
      <circle cx="24.4" cy="19.3" r=".8" fill="#fff" />
      <circle cx="36.4" cy="19.3" r=".8" fill="#fff" />
    </g>
    <path d="M35 43q8 5 15-3l2 3q-8 8-17 4z" fill="#2f62c8" stroke="#173a86" />
    <circle cx="42" cy="48.5" r="2.5" fill="#ffd23e" stroke="#8a6a10" />
  </svg>
);
