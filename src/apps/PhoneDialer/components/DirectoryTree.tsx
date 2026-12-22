import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dialer.module.scss';

import TreeStrip from '@/assets/phone-dialer/tree.png';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';

export interface TreeNode {
  id: string;
  label: string;
  /** Place de l'icône dans la bande de `dialer.exe`. */
  icon: number;
  children?: TreeNode[];
}

interface DirectoryTreeProps {
  nodes: TreeNode[];
  selected: string;
  collapsed: string[];
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onContextMenu: (event: React.MouseEvent, id: string) => void;
}

/** Volet de gauche : annuaires, numérotation rapide et salle de conférence. */
export const DirectoryTree: React.FC<DirectoryTreeProps> = ({ nodes, selected, collapsed, onSelect, onToggle, onOpen, onContextMenu }) => {
  const { t } = useTranslation();
  const isOpen = ({ id, children }: TreeNode) => Boolean(children?.length) && !collapsed.includes(id);
  const flatten = (list: TreeNode[], parent?: TreeNode): { node: TreeNode; parent?: TreeNode }[] =>
    list.flatMap((node) => [{ node, parent }, ...(isOpen(node) ? flatten(node.children!, node) : [])]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const rows = flatten(nodes);
    const index = rows.findIndex(({ node }) => node.id === selected);
    if (index < 0) return;
    const { node, parent } = rows[index];
    const go = (target: number) => onSelect(rows[Math.max(0, Math.min(rows.length - 1, target))].node.id);
    const actions: Record<string, () => void> = {
      ArrowDown: () => go(index + 1),
      ArrowUp: () => go(index - 1),
      Home: () => go(0),
      End: () => go(rows.length - 1),
      ArrowRight: () => (node.children?.length && !isOpen(node) ? onToggle(node.id) : node.children?.length && go(index + 1)),
      ArrowLeft: () => (isOpen(node) ? onToggle(node.id) : parent && onSelect(parent.id)),
      Enter: () => onOpen(node.id),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  };

  const render = (list: TreeNode[]) =>
    list.map((node) => (
      <li key={node.id} role="treeitem" aria-expanded={node.children?.length ? isOpen(node) : undefined} aria-selected={node.id === selected}>
        <div
          onMouseDown={() => onSelect(node.id)}
          onDoubleClick={() => (node.children?.length ? onToggle(node.id) : onOpen(node.id))}
          onContextMenu={(event) => {
            onSelect(node.id);
            onContextMenu(event, node.id);
          }}
        >
          {node.children?.length ? (
            <button
              type="button"
              tabIndex={-1}
              aria-label={t(isOpen(node) ? 'tree.collapse' : 'tree.expand')}
              data-open={isOpen(node) ? '' : undefined}
              onMouseDown={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
              onClick={() => onToggle(node.id)}
            />
          ) : (
            <i />
          )}
          <StripIcon strip={TreeStrip} index={node.icon} />
          <span>{node.label}</span>
        </div>
        {isOpen(node) && <ul role="group">{render(node.children!)}</ul>}
      </li>
    ));

  return (
    <ul role="tree" tabIndex={0} className={styles.tree} onKeyDown={handleKeyDown}>
      {render(nodes)}
    </ul>
  );
};
