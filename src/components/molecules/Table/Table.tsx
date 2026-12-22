import React, { useRef } from 'react';
import styles from './Table.module.scss';
import { flexRender, Row, Table as TableType } from '@tanstack/react-table';

interface TableProps<TData> extends React.HTMLAttributes<HTMLDivElement> {
  table: TableType<TData>
  columnSizeVars: {
    [key: string]: number
  }
  onRowDoubleClick?: (row: TData) => void
  /** Le clic droit sélectionne d'abord la ligne. */
  onRowContextMenu?: (event: React.MouseEvent, row: TData) => void
}

export const Table = <TData,>({
  table,
  columnSizeVars,
  onRowDoubleClick,
  onRowContextMenu,
  ...props
}: TableProps<TData>): React.ReactElement => {
  const tableRef = useRef<HTMLDivElement | null>(null);

  const rows = table.getRowModel().rows;

  const select = (row: Row<TData>) => {
    if (row.getCanSelect() && !row.getIsSelected()) row.toggleSelected(true);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const current = rows.findIndex((row) => row.getIsSelected());
    const target = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const row = rows[Math.max(0, Math.min(rows.length - 1, target))];
    if (!row) return;
    select(row);
    tableRef.current?.querySelector(`[data-row-id="${CSS.escape(row.id)}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div
        ref={tableRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={styles.divTable}
        style={{
        ...columnSizeVars,
        width: table.getTotalSize(),
        }}
        {...props}
    >
      <div className={styles.thead}>
        {table.getHeaderGroups().map(headerGroup => (
          <div key={headerGroup.id} className={styles.tr}>
            {headerGroup.headers.map(header => (
              <div
              key={header.id}
              className={styles.th}
              style={{
                  width: `calc(var(--header-${header.id}-size) * 1px)`,
              }}
              onClick={!header.column.getIsResizing() ? header.column.getToggleSortingHandler() : undefined}
              >
              {header.isPlaceholder
                ? null
                : flexRender(header.column.columnDef.header, header.getContext())}
              {/* Zone de redimensionnement */}
              <div
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={() => header.column.resetSize()}
                onMouseDown={header.getResizeHandler()}
                onTouchStart={header.getResizeHandler()}
                className={`${styles.resizer} ${header.column.getIsResizing() ? styles.isResizing : ''}`}
              />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className={styles.tbody}>
        {rows.map(row => (
          <div
            key={row.id}
            data-row-id={row.id}
            aria-selected={row.getIsSelected()}
            className={`${styles.tr} ${row.getIsSelected() ? styles.selected : ''}`}
            onClick={() => select(row)}
            onDoubleClick={() => onRowDoubleClick?.(row.original)}
            onContextMenu={(event) => {
              if (!onRowContextMenu) return;
              event.preventDefault();
              select(row);
              onRowContextMenu(event, row.original);
            }}
          >
          {row.getVisibleCells().map(cell => (
            <div
              key={cell.id}
              className={styles.td}
              style={{
              width: `calc(var(--col-${cell.column.id}-size) * 1px)`,
            }}
            >
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </div>
          ))}
          </div>
        ))}
      </div>
    </div>
  );
};
