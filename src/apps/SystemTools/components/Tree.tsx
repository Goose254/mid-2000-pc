import React from 'react';
import { useTranslation } from 'react-i18next';
import { RenameInput } from '@/components/atoms/RenameInput/RenameInput';
import styles from './tools.module.scss';

interface TreeProps {
  /** Racines, puis enfants de chacune. */
  nodes: string[];
  childrenOf: (id: string) => string[];
  labelOf: (id: string) => React.ReactNode;
  iconOf: (id: string, isOpen: boolean) => string;
  /** Marque posée sur l'icône (périphérique désactivé). */
  overlayOf?: (id: string) => string | undefined;
  open: string[];
  selected: string;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  /** Élément dont on tape le nouveau nom. */
  renaming?: string | null;
  onRename?: (id: string, name: string) => void;
  onCancelRename?: () => void;
  onNodeMenu?: (event: React.MouseEvent, id: string) => void;
}

const TreeNodes: React.FC<TreeProps> = ({ nodes, ...tree }) => {
  const { t } = useTranslation();
  return (
    <>
      {nodes.map((id) => {
        const children = tree.childrenOf(id);
        const overlay = tree.overlayOf?.(id);
        const isOpen = tree.open.includes(id) && children.length > 0;
        return (
          <li key={id} role="treeitem" aria-expanded={children.length > 0 ? isOpen : undefined} aria-selected={id === tree.selected}>
            <div>
              <button
                type="button"
                className={styles.toggle}
                tabIndex={-1}
                disabled={children.length === 0}
                aria-label={t(isOpen ? 'tree.collapse' : 'tree.expand')}
                onClick={() => tree.onToggle(id)}
              >
                {isOpen ? '−' : '+'}
              </button>
              <img src={tree.iconOf(id, id === tree.selected)} alt="" />
              {overlay && <img className={styles.overlay} src={overlay} alt="" />}
              {id === tree.renaming ? (
                <RenameInput itemKey={id} name={String(tree.labelOf(id))} onCommit={tree.onRename!} onCancel={tree.onCancelRename!} />
              ) : (
                <span
                  data-selected={id === tree.selected}
                  onMouseDown={() => tree.onSelect(id)}
                  onDoubleClick={() => tree.onToggle(id)}
                  onContextMenu={(event) => tree.onNodeMenu?.(event, id)}
                >
                  {tree.labelOf(id)}
                </span>
              )}
            </div>
            {isOpen && (
              <ul role="group">
                <TreeNodes {...tree} nodes={children} />
              </ul>
            )}
          </li>
        );
      })}
    </>
  );
};

/** Arborescence de Windows : dossiers à déplier, flèches du clavier comprises. */
export const Tree: React.FC<TreeProps> = (props) => {
  const { nodes, childrenOf, open, selected, onSelect, onToggle } = props;
  const visible = (ids: string[]): string[] => ids.flatMap((id) => [id, ...(open.includes(id) ? visible(childrenOf(id)) : [])]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const list = visible(nodes);
    const index = list.indexOf(selected);
    const isOpen = open.includes(selected);
    const parent = list.slice(0, index).reverse().find((id) => childrenOf(id).includes(selected));
    const actions: Record<string, () => void> = {
      ArrowDown: () => onSelect(list[Math.min(list.length - 1, index + 1)]),
      ArrowUp: () => onSelect(list[Math.max(0, index - 1)]),
      ArrowRight: () => (isOpen || childrenOf(selected).length === 0 ? onSelect(list[Math.min(list.length - 1, index + 1)]) : onToggle(selected)),
      ArrowLeft: () => (isOpen && childrenOf(selected).length > 0 ? onToggle(selected) : parent && onSelect(parent)),
      Home: () => onSelect(list[0]),
      End: () => onSelect(list[list.length - 1]),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  };

  return (
    <ul className={styles.tree} role="tree" tabIndex={0} onKeyDown={handleKeyDown}>
      <TreeNodes {...props} />
    </ul>
  );
};
