<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFechaHora } from '@/utils/formatearFecha';
import type { HistorialPrecioUniforme } from './tipos';

withDefaults(
  defineProps<{
    uniforme: string | null;
    historial: HistorialPrecioUniforme[];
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
    id="modalHistorialPrecioUniforme"
    icono="bi-clock-history"
    titulo="Historial de Precio del Uniforme"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="uniforme" class="mb-3">
      <span class="fw-semibold text-dark text-capitalize">{{ uniforme }}</span>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando historial…</div>
    <div v-else-if="historial.length === 0" class="text-center text-secondary py-4">
      Este uniforme no tiene modificaciones de precio registradas.
    </div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Usuario</th>
            <th class="text-end">Monto Anterior</th>
            <th class="text-end">Monto Nuevo</th>
            <th>Motivo</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in historial" :key="fila.id_historial">
            <td>{{ formatearFechaHora(fila.fecha_modificacion) }}</td>
            <td class="fw-semibold text-dark">{{ fila.usuario }}</td>
            <td class="text-end">Q{{ Number(fila.monto_anterior).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(fila.monto_nuevo).toFixed(2) }}</td>
            <td class="text-secondary small">{{ fila.motivo }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>
