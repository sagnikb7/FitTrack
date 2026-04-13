import React from 'react';
import styles from './Badge.module.css';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'accent' | 'success' | 'muted';
}

const Badge: React.FC<BadgeProps> = ({ children, variant = 'default' }) => {
  const classes = [styles.badge, styles[variant]].join(' ');

  return <span className={classes}>{children}</span>;
};

export default Badge;
