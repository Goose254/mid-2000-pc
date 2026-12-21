import React, { useState } from 'react';
import { ColumnDef, getCoreRowModel, getSortedRowModel, SortingState, useReactTable } from '@tanstack/react-table';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import { Table } from '@/components/molecules/Table/Table';
import styles from './tabs.module.scss';

interface TabTableProps<Row> {
  data: Row[];
  // Chaque colonne a son propre type de valeur.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<Row, any>[];
  getRowId: (row: Row) => string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRowDoubleClick?: (row: Row) => void;
  onRowContextMenu?: (event: React.MouseEvent, row: Row) => void;
  className?: string;
}

/** Tableau d'un onglet : colonnes redimensionnables, tri, une ligne sélectionnée. */
export const TabTable = <Row,>({
  data,
  columns,
  getRowId,
  selectedId,
  onSelect,
  onRowDoubleClick,
  onRowContextMenu,
  className = styles.tableContainer,
}: TabTableProps<Row>): React.ReactElement => {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    getRowId,
    defaultColumn: { minSize: 55, maxSize: 800 },
    columnResizeMode: 'onChange',
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableMultiRowSelection: false,
    onSortingChange: setSorting,
    onRowSelectionChange: (updater) => {
      const next = typeof updater === 'function' ? updater(table.getState().rowSelection) : updater;
      const id = Object.keys(next)[0];
      if (id !== undefined) onSelect(id);
    },
    state: { sorting, rowSelection: selectedId === null ? {} : { [selectedId]: true } },
  });

  const columnSizeVars: Record<string, number> = {};
  for (const header of table.getFlatHeaders()) {
    columnSizeVars[`--header-${header.id}-size`] = header.getSize();
    columnSizeVars[`--col-${header.column.id}-size`] = header.column.getSize();
  }

  return (
    <OverlayScrollbarsComponent
      className={`overlayscrollbars-react ${className}`}
      options={{ scrollbars: { autoHide: 'never', clickScroll: true } }}
      defer
    >
      <Table
        table={table}
        columnSizeVars={columnSizeVars}
        onRowDoubleClick={onRowDoubleClick}
        onRowContextMenu={onRowContextMenu}
      />
    </OverlayScrollbarsComponent>
  );
};
