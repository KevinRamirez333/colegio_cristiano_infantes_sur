<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteMaterias from '@/views/gestionMaterias/ModalReporteMaterias.vue';
import type { FiltrosReporteMaterias, GradoOpcionReporte } from '@/views/gestionMaterias/tipos';

// Tarjeta autocontenida: no duplica el reporte de materias disponibles, reutiliza el
// mismo modal y el mismo permiso que ya existen en Gestión de Materias, solo lo
// expone también desde el apartado de Reportería > Reportes Académicos.
const MODULO = 'materias';

const gradosCatalogo = ref<GradoOpcionReporte[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados');
    gradosCatalogo.value = response.data
      .filter((g: any) => g.estado === 'activo')
      .map((g: any) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }));
  } catch {
    gradosCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'reporte-disponibles')) {
    cargarGrados();
  }
});

const refModalReporteMaterias = ref<InstanceType<typeof ModalReporteMaterias> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteMaterias(filtros: FiltrosReporteMaterias) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/materias/reportes/disponibles', {
      params: {
        idGrado: filtros.idGrado ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? 'materias-disponibles.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteMaterias.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-disponibles')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-journal-bookmark icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Materias Disponibles</h2>
          <p class="text-secondary small mb-0">
            Materias asignadas a un grado puntual o a todos los grados a la vez.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteMaterias')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteMaterias
      ref="refModalReporteMaterias"
      :grados-catalogo="gradosCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteMaterias"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
