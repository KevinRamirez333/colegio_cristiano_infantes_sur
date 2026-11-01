<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteRecepcion from '@/views/gestionRecepcion/ModalReporteRecepcion.vue';
import type { FiltrosReporteRecepcion, RecepcionSemanal } from '@/views/gestionRecepcion/tipos';

// Tarjeta autocontenida: no duplica el reporte de turnos de recepción, reutiliza el
// mismo modal y el mismo permiso que ya existen en Gestión de Recepción, solo lo
// expone también desde el apartado de Reportería > Reportes Administrativos.
const MODULO = 'recepcion';

// GET /recepciones ya devuelve solo las semanas del ciclo activo; sin ciclo activo
// falla y el selector del modal queda vacío y deshabilitado.
const recepciones = ref<RecepcionSemanal[]>([]);
async function cargarRecepciones() {
  try {
    const response = await api.get('/recepciones');
    recepciones.value = response.data;
  } catch {
    recepciones.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'reporte-turnos')) {
    cargarRecepciones();
  }
});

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
        idRecepcion: filtros.idRecepcion,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `turnos-recepcion-${formatearFecha(filtros.semanaInicio).replace(/\//g, '-')}_a_${formatearFecha(filtros.semanaFin).replace(/\//g, '-')}.pdf`;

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
            Catedráticos responsables de la recepción estudiantil en una semana del ciclo activo.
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
      :recepciones="recepciones"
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
