'use client';

import React from 'react';
import { EmptyState, LoadingState } from './States';

export interface StatColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  isNumeric?: boolean;
  stickyLeft?: boolean;
  render: (row: T) => React.ReactNode;
}

export function StatTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle = 'Datos no disponibles',
  emptyDescription,
  onRowClick,
  className = '',
}: {
  columns: StatColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  className?: string;
}) {
  if (loading) {
    return <LoadingState variant="table" rows={6} className={className} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} className={className} />;
  }

  return (
    <div
      className={`overflow-x-auto rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ${className}`}
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`whitespace-nowrap px-4 py-3 text-xs font-medium text-[var(--text-muted)] ${
                  col.align === 'right' || col.isNumeric
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                } ${
                  col.stickyLeft
                    ? 'sticky left-0 z-10 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                    : ''
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={rowKey(row, idx)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-[var(--border-subtle)] last:border-b-0 ${
                onRowClick
                  ? 'transition-functional cursor-pointer hover:bg-[var(--bg-interactive-hover)]'
                  : ''
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`whitespace-nowrap px-4 py-3 text-sm text-[var(--text-primary)] ${
                    col.align === 'right' || col.isNumeric
                      ? 'tabular-nums text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                  } ${
                    col.stickyLeft
                      ? 'sticky left-0 z-10 border-r border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-medium'
                      : ''
                  }`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
