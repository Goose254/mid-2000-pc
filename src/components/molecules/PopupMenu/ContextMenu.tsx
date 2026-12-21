import React from 'react';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { PopupMenu } from './PopupMenu';

interface ContextMenuProps {
  /** Position du clic droit. */
  x: number;
  y: number;
  onClose: () => void;
  children: React.ReactNode;
}

/** Menu contextuel (clic droit), commun au bureau et aux applications. */
export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, onClose, children }) => (
  <PopupMenu anchor={{ left: x, top: y, bottom: y }} onClose={onClose}>
    <FloatingMenu>{children}</FloatingMenu>
  </PopupMenu>
);
