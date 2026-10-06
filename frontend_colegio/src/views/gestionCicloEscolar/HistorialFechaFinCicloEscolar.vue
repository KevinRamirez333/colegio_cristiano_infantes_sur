<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFecha, formatearFechaHora } from '@/utils/formatearFecha';
import type { HistorialFechaFinCiclo } from './tipos';

withDefaults(
  defineProps<{
    ciclo: string | null;
    historial: HistorialFechaFinCiclo[];
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    cargando: false,
    error: null,
  },
);
</script>

<template>
  <ModalBase
    id="modalHistorialFechaFinCicloEscolar"
    icono="bi-clock-history"
    titulo="Historial de la Fecha de Fin"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="ciclo" class="mb-3">
      <span class="fw-semibold text-dark">{{ ciclo }}</span>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando historial…</div>
    <div v-else-if="historial.length === 0" class="text-center text-secondary py-4">
      La fecha de fin de este ciclo escolar nunca se ha modificado.
    </div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha del cambio</th>
            <th>Modificado por</th>
            <th>Fecha de fin anterior</th>
            <th>Fecha de fin nueva</th>
            <th>Motivo</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in historial" :key="fila.id_historial">
            <td>{{ formatearFechaHora(fila.fecha_modificacion) }}</td>
            <td class="fw-semibold text-dark">{{ fila.usuario }}</td>
            <td>{{ formatearFecha(fila.fecha_fin_anterior) }}</td>
            <td>{{ formatearFecha(fila.fecha_fin_nueva) }}</td>
            <td class="text-secondary small">{{ fila.motivo }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>
