<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteSolvenciaMensualidad from '@/views/gestionPagoMensualidad/ModalReporteSolvenciaMensualidad.vue';
import type { AlumnoOpcion, CicloOpcion, FiltrosReporteSolvenciaMensualidad } from '@/views/gestionPagoMensualidad/tipos';

// Tarjeta autocontenida: no duplica el reporte de solvencia, reutiliza el mismo modal
// y el mismo permiso que ya existen en Control de Mensualidades, solo lo expone
// también desde el apartado de Reportería > Reportes Financieros.
const MODULO = 'Pago-Mensualidades';

const ciclos = ref<CicloOpcion[]>([]);
const alumnos = ref<AlumnoOpcion[]>([]);

async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch {
    ciclos.value = [];
  }
}

async function cargarAlumnos() {
  try {
    const response = await api.get('/alumnos');
    alumnos.value = response.data.filter((a: AlumnoOpcion) => a.estado === 'activo');
  } catch {
    alumnos.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'Reporte-Solvencia')) {
    cargarCiclos();
    cargarAlumnos();
  }
});

const refModalReporteSolvenciaMensualidad = ref<InstanceType<typeof ModalReporteSolvenciaMensualidad> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteSolvencia(filtros: FiltrosReporteSolvenciaMensualidad) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-mensualidades/reportes/solvencia', {
      params: { idAlumno: filtros.idAlumno, idCiclo: filtros.idCiclo, fechaGeneracion },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `reporte-solvencia-mensualidad-${filtros.idAlumno}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteSolvenciaMensualidad.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'Reporte-Solvencia')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-person-check icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Solvencia de Mensualidad por Alumno</h2>
          <p class="text-secondary small mb-0">
            Consulta qué meses de mensualidad (enero a octubre) tiene pagados y cuáles pendientes un alumno en un
            ciclo escolar.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteSolvenciaMensualidad')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteSolvenciaMensualidad
      ref="refModalReporteSolvenciaMensualidad"
      :alumnos="alumnos"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteSolvencia"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
