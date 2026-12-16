import React from 'react';
import Link from 'next/link';
import { EmptyState, PageHeader } from '@/components';

export default function PredictionsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Predicciones"
        subtitle="Espacio reservado para modelos probabilísticos calibrados sobre muestras históricas reales."
        actions={
          <Link
            href="/analytics/center"
            className="rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white"
          >
            Ir al Centro de Análisis
          </Link>
        }
      />

      <EmptyState
        title="Pendiente de conexión"
        description="Las proyecciones probabilísticas calibradas se mostrarán cuando el servicio estadístico de modelos esté conectado. Nunca se muestran probabilidades inventadas."
      />
    </div>
  );
}
