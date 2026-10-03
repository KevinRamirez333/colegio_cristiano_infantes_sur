<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DetalleRecepcion, RecepcionSemanal } from './tipos';
import { formatearFecha } from '@/utils/formatearFecha';

const props = withDefaults(
  defineProps<{
    recepcion: RecepcionSemanal | null;
    vinculados: DetalleRecepcion[];
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    cargando: false,
    error: null,
  },
);

const etiquetasTurno: Record<DetalleRecepcion['turno'], string> = {
  entrada: 'Entrada',
  salida: 'Salida',
  ambos: 'Ambos',
};

// Solo interesan los vínculos que seguían activos cuando la semana se finalizó (o se
// anuló): uno desvinculado antes de ese momento ya no formaba parte de la asignación real.
const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

// Este modal es de solo lectura y lo reutilizan dos casos distintos (ver
// GestionRecepcion.vue): una semana finalizada (ya transcurrió) y una anulada (se
// canceló antes de tiempo). El contenido es el mismo formato; solo cambian el
// título/ícono/mensaje para que quede claro de cuál de los dos se trata.
const esAnulada = computed(() => props.recepcion?.estado === 'anulado');
const titulo = computed(() => (esAnulada.value ? 'Detalle Histórico' : 'Catedráticos Asignados'));
const icono = computed(() => (esAnulada.value ? 'bi-clock-history' : 'bi-eye'));
const mensajeSinVinculados = computed(() =>
  esAnulada.value ? 'Esta semana fue anulada.' : 'Esta semana no tuvo catedráticos asignados.',
);
</script>

<template>
  <ModalBase
    id="modalDetalleCatedraticosAsignados"
    :icono="icono"
    :titulo="titulo"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Semana</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ recepcion?.ciclo }} · {{ formatearFecha(recepcion?.semana_inicio ?? '') }} –
        {{ formatearFecha(recepcion?.semana_fin ?? '') }}
      </p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando catedráticos asignados…</div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Catedrático</th>
            <th>Turno</th>
          </tr>
        </thead>
        <tbody v-if="vinculadosActivos.length === 0">
          <tr>
            <td colspan="2" class="text-center text-secondary py-3">
              {{ mensajeSinVinculados }}
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr v-for="detalle in vinculadosActivos" :key="detalle.id_empleado">
            <td class="fw-semibold text-dark">{{ detalle.nombreCatedratico }} {{ detalle.apellidoCatedratico }}</td>
            <td>{{ etiquetasTurno[detalle.turno] }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
</style>
