<script setup lang="ts">
import { ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteSuspension from '@/views/gestionSuspensiones/ModalReporteSuspension.vue';
import type { FiltrosReporteSuspension } from '@/views/gestionSuspensiones/tipos';

// Tarjeta autocontenida: no duplica el reporte de suspensiones, reutiliza el
// mismo modal y el mismo permiso que ya existen en Gestión de Suspensiones,
// solo lo expone también desde el apartado de Reportería > Reportes Académicos.
const MODULO = 'suspensiones';

const refModalReporteSuspension = ref<InstanceType<typeof ModalReporteSuspension> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteSuspensiones(filtros: FiltrosReporteSuspension) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/suspensiones/reportes/periodo', {
      params: {
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `suspensiones-periodo-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteSuspension.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-suspensiones')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-exclamation-octagon icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Suspensiones</h2>
          <p class="text-secondary small mb-0">Detalle de las suspensiones vigentes en un rango de fechas.</p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteSuspension')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteSuspension
      ref="refModalReporteSuspension"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteSuspensiones"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
