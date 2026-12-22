import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './TreeView.module.scss';

import { useFsStore } from '@/common/fs';
import { desktopNode, findInTree, TreeNode, visibleRows } from '../folderTree';
import { FolderIcon, Location, OpenFolderIcon, sameLocation } from '../model';

interface TreeViewProps {
  label: string;
  location: Location;
  showHidden: boolean;
  onSelect: (node: TreeNode) => void;
}

/** Arbre des dossiers, déplié jusqu'à l'emplacement courant. */
export const TreeView: React.FC<TreeViewProps> = ({ label, location, showHidden, onSelect }) => {
  const { i18n } = useTranslation();
  const root = useFsStore((state) => state.root);
  const rootNode = useMemo(() => {
    void [root, i18n.language]; // relit l'arbre quand le disque ou la langue change
    return desktopNode(showHidden);
  }, [root, showHidden, i18n.language]);

  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set(['desktop', 'computer', 'drive:C']));
  /** Nœud choisi : deux nœuds peuvent mener au même dossier. */
  const [chosenId, setChosenId] = useState<string | null>(null);
  const treeRef = useRef<HTMLDivElement>(null);

  // Suit la navigation : déplie les parents du dossier affiché.
  useEffect(() => {
    const parents = findInTree(desktopNode(showHidden), location).slice(0, -1);
    if (parents.length > 0) setExpanded((current) => new Set([...current, ...parents.map((node) => node.id)]));
  }, [location, showHidden]);

  const rows = visibleRows(rootNode, expanded);
  const isHere = (node: TreeNode) => node.location !== null && sameLocation(node.location, location);
  const current = rows.findIndex((row) => row.node.id === chosenId && isHere(row.node));
  const activeIndex = current === -1 ? rows.findIndex((row) => isHere(row.node)) : current;

  const choose = (node: TreeNode | undefined) => {
    if (!node) return;
    setChosenId(node.id);
    onSelect(node);
  };
  const toggle = (id: string) =>
    setExpanded((open) => {
      const next = new Set(open);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const row = rows[activeIndex];
    if (!row || event.altKey || event.ctrlKey) return;
    const parent = rows.slice(0, activeIndex).reverse().find((other) => other.depth < row.depth);
    const actions: Record<string, () => void> = {
      ArrowDown: () => choose(rows[activeIndex + 1]?.node),
      ArrowUp: () => choose(rows[activeIndex - 1]?.node),
      ArrowRight: () => {
        if (row.hasChildren && !row.isOpen) toggle(row.node.id);
        else if (row.isOpen) choose(rows[activeIndex + 1]?.node);
      },
      ArrowLeft: () => {
        if (row.isOpen) toggle(row.node.id);
        else choose(parent?.node);
      },
      Home: () => choose(rows[0].node),
      End: () => choose(rows[rows.length - 1].node),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  useEffect(() => {
    treeRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  return (
    <div ref={treeRef} role="tree" aria-label={label} tabIndex={0} className={styles.tree} onKeyDown={handleKeyDown}>
      {rows.map(({ node, depth, hasChildren, isOpen }, index) => (
        <div
          key={node.id}
          role="treeitem"
          aria-level={depth + 1}
          aria-selected={index === activeIndex}
          aria-expanded={hasChildren ? isOpen : undefined}
          data-drop-path={node.location?.kind === 'folder' ? node.location.path : undefined}
          data-drop-trash={node.location?.kind === 'trash' ? '' : undefined}
          className={styles.row}
          style={{ paddingLeft: depth * 16 + 2 }}
          onClick={() => choose(node)}
          onDoubleClick={() => hasChildren && toggle(node.id)}
        >
          {hasChildren ? (
            <button
              type="button"
              tabIndex={-1}
              className={`${styles.toggle} ${isOpen ? styles.open : ''}`}
              aria-hidden="true"
              onClick={(event) => {
                event.stopPropagation();
                toggle(node.id);
              }}
            >
              </button>
          ) : (
            <span className={styles.spacer} />
          )}
          <img src={index === activeIndex && node.icon === FolderIcon ? OpenFolderIcon : node.icon} alt="" draggable={false} />
          <span className={styles.label}>{node.label}</span>
        </div>
      ))}
    </div>
  );
};
