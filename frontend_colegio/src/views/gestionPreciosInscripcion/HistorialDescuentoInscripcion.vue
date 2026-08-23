<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFecha, formatearFechaHora } from '@/utils/formatearFecha';
import type { HistorialDescuentoInscripcion } from './tipos';

withDefaults(
  defineProps<{
    historial: HistorialDescuentoInscripcion[];
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    cargando: false,
    error: null,
  },
);

function fechaLimiteTexto(fecha: string | null): string {
  return fecha ? formatearFecha(fecha) : 'Sin descuento';
}
</script>

<template>
  <ModalBase
    id="modalHistorialDescuentoInscripcion"
    icono="bi-clock-history"
    titulo="Historial del Descuento por Pronto Pago"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="cargando" class="text-center text-secondary py-4">Cargando historial…</div>
    <div v-else-if="historial.length === 0" class="text-center text-secondary py-4">
      El descuento por pronto pago de este ciclo no tiene modificaciones registradas.
    </div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Usuario</th>
            <th>Fecha Límite Anterior</th>
            <th class="text-end">Monto Anterior</th>
            <th>Fecha Límite Nueva</th>
            <th class="text-end">Monto Nuevo</th>
            <th>Motivo</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in historial" :key="fila.id_historial">
            <td>{{ formatearFechaHora(fila.fecha_modificacion) }}</td>
            <td class="fw-semibold text-dark">{{ fila.usuario }}</td>
            <td>{{ fechaLimiteTexto(fila.fecha_limite_anterior) }}</td>
            <td class="text-end">Q{{ Number(fila.monto_anterior).toFixed(2) }}</td>
            <td>{{ fechaLimiteTexto(fila.fecha_limite_nueva) }}</td>
            <td class="text-end">Q{{ Number(fila.monto_nuevo).toFixed(2) }}</td>
            <td class="text-secondary small">{{ fila.motivo }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>
