<script setup lang="ts">
import { ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteRecepcion from '@/views/gestionRecepcion/ModalReporteRecepcion.vue';
import type { FiltrosReporteRecepcion } from '@/views/gestionRecepcion/tipos';

// Tarjeta autocontenida: no duplica el reporte de turnos de recepción, reutiliza el
// mismo modal y el mismo permiso que ya existen en Gestión de Recepción, solo lo
// expone también desde el apartado de Reportería > Reportes Administrativos.
const MODULO = 'recepcion';

const refModalReporteRecepcion = ref<InstanceType<typeof ModalReporteRecepcion> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteTurnos(filtros: FiltrosReporteRecepcion) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/recepciones/reportes/turnos', {
      params: {
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `turnos-recepcion-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteRecepcion.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-turnos')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-door-open icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Turnos de Recepción</h2>
          <p class="text-secondary small mb-0">
            Catedráticos responsables de la recepción estudiantil por semana, en un rango de fechas.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteRecepcion')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteRecepcion
      ref="refModalReporteRecepcion"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteTurnos"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
