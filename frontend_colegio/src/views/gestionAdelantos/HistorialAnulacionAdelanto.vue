<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFechaHora } from '@/utils/formatearFecha';
import type { HistorialAnulacionAdelanto } from './tipos';

withDefaults(
  defineProps<{
    adelanto: string | null;
    historial: HistorialAnulacionAdelanto[];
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
    id="modalHistorialAnulacionAdelanto"
    icono="bi-slash-circle"
    titulo="Motivo de Anulación del Adelanto"
    :error="error"
    ocultar-accion-guardar
  >
    <div v-if="adelanto" class="mb-3">
      <span class="fw-semibold text-dark">{{ adelanto }}</span>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando motivo de anulación…</div>
    <div v-else-if="historial.length === 0" class="text-center text-secondary py-4">
      Este adelanto no tiene un motivo de anulación registrado.
    </div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Anulado por</th>
            <th>Motivo</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="fila in historial" :key="fila.id_historial">
            <td>{{ formatearFechaHora(fila.fecha_anulacion) }}</td>
            <td class="fw-semibold text-dark">{{ fila.usuario }}</td>
            <td class="text-secondary small">{{ fila.motivo }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>
