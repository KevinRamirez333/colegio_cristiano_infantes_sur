<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteHorario from '@/views/gestionHorarios/ModalReporteHorario.vue';
import type {
  DocenteOpcionReporte,
  FiltrosReporteHorario,
  GradoOpcionReporte,
  SeccionCatalogoReporte,
} from '@/views/gestionHorarios/tipos';

// Tarjeta autocontenida: no duplica el reporte de horarios, reutiliza el mismo modal y
// el mismo permiso que ya existen en Gestión de Horarios, solo lo expone también desde
// el apartado de Reportería > Reportes Académicos.
const MODULO = 'horarios';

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

const seccionesCatalogo = ref<SeccionCatalogoReporte[]>([]);
async function cargarSecciones() {
  try {
    const response = await api.get('/secciones');
    seccionesCatalogo.value = response.data;
  } catch {
    seccionesCatalogo.value = [];
  }
}

const docentesCatalogo = ref<DocenteOpcionReporte[]>([]);
async function cargarDocentes() {
  try {
    const response = await api.get('/catedraticos');
    docentesCatalogo.value = response.data.filter((d: DocenteOpcionReporte) => d.estado === 'activo');
  } catch {
    docentesCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'reporte-horarios')) {
    cargarGrados();
    cargarSecciones();
    cargarDocentes();
  }
});

const refModalReporteHorario = ref<InstanceType<typeof ModalReporteHorario> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteHorarios(filtros: FiltrosReporteHorario) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/horarios/reportes/horario', {
      params: {
        tipo: filtros.tipo,
        idGrado: filtros.idGrado ?? undefined,
        idSeccion: filtros.idSeccion ?? undefined,
        idDocente: filtros.idDocente ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo = extraerNombreArchivo(response.headers['content-disposition']) ?? 'horario.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteHorario.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="permisosService.puede(MODULO, 'reporte-horarios')" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-calendar3 icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Horarios</h2>
          <p class="text-secondary small mb-0">
            Horario semanal de un grado (por sección o todas a la vez) o de un docente.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteHorario')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteHorario
      ref="refModalReporteHorario"
      :grados-catalogo="gradosCatalogo"
      :secciones-catalogo="seccionesCatalogo"
      :docentes-catalogo="docentesCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteHorarios"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
