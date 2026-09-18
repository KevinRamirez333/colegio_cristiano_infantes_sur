<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteActividades from '@/views/gestionActividades/ModalReporteActividades.vue';
import type { CicloOpcionReporte, FiltrosReporteActividades } from '@/views/gestionActividades/tipos';

// Tarjeta autocontenida: no duplica el reporte de actividades, reutiliza el mismo modal
// y el mismo permiso que ya existen en Gestión de Actividades, solo lo expone también
// desde el apartado de Reportería > Reportes Académicos.
const MODULO = 'actividades';

const ciclosCatalogo = ref<CicloOpcionReporte[]>([]);
async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclosCatalogo.value = response.data;
  } catch {
    ciclosCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'reporte-programadas')) {
    cargarCiclos();
  }
});

const refModalReporteActividades = ref<InstanceType<typeof ModalReporteActividades> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteActividades(filtros: FiltrosReporteActividades) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/actividades/reportes/periodo', {
      params: {
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        idCiclo: filtros.idCiclo,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `actividades-programadas-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteActividades.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-programadas')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-stars icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Actividades Programadas</h2>
          <p class="text-secondary small mb-0">
            Actividades programadas en un rango de fechas de un ciclo escolar.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteActividades')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteActividades
      ref="refModalReporteActividades"
      :ciclos="ciclosCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteActividades"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
