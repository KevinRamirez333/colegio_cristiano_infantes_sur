<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import { formatearFechaHora } from '@/utils/formatearFecha';

// Modal reutilizable que muestra quién anuló un registro, cuándo y por qué (pagos,
// adelantos, ciclos, etc.). Es de solo lectura: quien lo usa carga el historial desde su
// endpoint /historial-anulacion y se lo pasa por `historial`. Un registro anulado no se
// reactiva, así que normalmente hay una sola fila.
interface FilaMotivoAnulacion {
  id_historial: number;
  usuario?: string;
  motivo: string;
  fecha_anulacion: string;
}

withDefaults(
  defineProps<{
    // Id del elemento .modal (ej. 'modalMotivoAnulacionPagoMensualidad'): lo usa abrirModal().
    id: string;
    titulo: string;
    // Identifica el registro anulado (ej. el nombre del encargado y el comprobante).
    descripcion: string | null;
    // Texto cuando no hay motivo guardado (ej. anulaciones anteriores a esta bitácora).
    textoSinMotivo: string;
    historial: FilaMotivoAnulacion[];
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
  <ModalBase :id="id" icono="bi-slash-circle" :titulo="titulo" :error="error" ocultar-accion-guardar>
    <div v-if="descripcion" class="mb-3">
      <span class="fw-semibold text-dark">{{ descripcion }}</span>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando motivo de anulación…</div>
    <div v-else-if="historial.length === 0" class="text-center text-secondary py-4">
      {{ textoSinMotivo }}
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
