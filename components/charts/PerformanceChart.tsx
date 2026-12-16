'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState, LoadingState } from '../ui/States';

export interface PerformancePoint {
  label: string;
  sublabel?: string;
  value: number;
  isOver?: boolean | null;
}

export function PerformanceChart({
  title,
  subtitle,
  unit,
  data,
  referenceLine = null,
  loading = false,
  emptyMessage = 'Datos no disponibles para generar esta visualización',
  height = 240,
  className = '',
}: {
  title: string;
  subtitle?: string;
  unit: string;
  data: PerformancePoint[];
  referenceLine?: number | null;
  loading?: boolean;
  emptyMessage?: string;
  height?: number;
  className?: string;
}) {
  if (loading) {
    return <LoadingState variant="chart" className={className} />;
  }

  return (
    <div
      className={`rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)] ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
          {subtitle ? (
            <p className="mt-1 text-xs text-[var(--text-muted)]">{subtitle}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span>Unidad: {unit}</span>
          {referenceLine !== null ? (
            <span className="tabular-nums rounded-[4px] border border-[var(--accent-cta)]/40 bg-[var(--accent-cta-soft)] px-2 py-0.5 font-medium text-[var(--accent-cta)]">
              Línea: {referenceLine}
            </span>
          ) : null}
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState title={emptyMessage} compact />
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={{ stroke: 'var(--border-subtle)' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--bg-surface)' }}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
                formatter={(val: number) => [`${val} ${unit}`, title]}
                labelFormatter={(label, payload) => {
                  const sub = payload?.[0]?.payload?.sublabel;
                  return sub ? `${label} · ${sub}` : String(label);
                }}
              />
              {referenceLine !== null ? (
                <ReferenceLine
                  y={referenceLine}
                  stroke="#F47735"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
              ) : null}
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={36}>
                {data.map((entry, idx) => {
                  let fill = '#1464A5';
                  if (entry.isOver === true) fill = '#16A36A';
                  else if (entry.isOver === false) fill = '#D94C4C';
                  return <Cell key={idx} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
