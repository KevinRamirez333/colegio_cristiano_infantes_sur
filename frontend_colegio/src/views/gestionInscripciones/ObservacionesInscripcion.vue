<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Inscripcion, TrasladoInscripcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';

withDefaults(
  defineProps<{
    inscripcion: Inscripcion | null;
    traslados?: TrasladoInscripcion[];
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    traslados: () => [],
    cargando: false,
    error: null,
  },
);

function cerrar() {
  cerrarModal('modalObservacionesInscripcion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalObservacionesInscripcion"
    icono="bi-clock-history"
    titulo="Historial de Traslados"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ inscripcion?.alumno }}</p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando historial…</div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>De</th>
            <th>A</th>
            <th>Observación</th>
          </tr>
        </thead>
        <tbody v-if="traslados.length === 0">
          <tr>
            <td colspan="4" class="text-center text-secondary py-3">
              Aún no se han registrado traslados de sección para este alumno.
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr v-for="traslado in traslados" :key="traslado.id_traslado">
            <td>{{ formatearFecha(traslado.fecha_traslado) }}</td>
            <td class="text-capitalize">{{ traslado.grado_origen }} — {{ traslado.seccion_origen }}</td>
            <td class="text-capitalize">{{ traslado.grado_destino }} — {{ traslado.seccion_destino }}</td>
            <td>{{ traslado.observacion || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. Aquí solo queda
   lo específico del contenido de este formulario. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
</style>
