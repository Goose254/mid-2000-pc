import React from 'react';
import styles from './Select.module.scss';

/** Liste déroulante au style de Windows XP. */
export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className = '', ...props }) => (
  <select className={`${styles.select} ${className}`} {...props} />
);
