<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteCalificaciones from './ModalReporteCalificaciones.vue';
import type { AlumnoCatalogoReporte, FiltrosReporteCalificaciones, GradoDelUsuarioReporte, SeccionCatalogoReporte } from './tipos';

const MODULO = 'Calificaciones';

// Catálogo del buscador flotante (modo "por estudiante"): solo hace falta cargarlo si el
// usuario tiene el permiso de ese reporte en particular.
const catalogoAlumnos = ref<AlumnoCatalogoReporte[]>([]);
async function cargarCatalogoAlumnos() {
  try {
    const response = await api.get('/calificaciones/reportes/alumnos');
    catalogoAlumnos.value = response.data;
  } catch {
    catalogoAlumnos.value = [];
  }
}

// Catálogos del selector grado→sección (modo "por grado"), mismo patrón que Gestión de
// Calificaciones: mis-grados ya viene acotado al usuario, secciones solo se usa para
// completar el selector cuando es ADMINISTRADOR.
const gradosDelUsuario = ref<GradoDelUsuarioReporte[]>([]);
const seccionesCatalogo = ref<SeccionCatalogoReporte[]>([]);
// El catálogo de secciones no es el listado plano de /secciones (el catálogo de nombres
// "A"/"B"/"C"): es la combinación grado+sección del ciclo activo (grado_seccion), la
// única forma de saber qué secciones ofrece CADA grado este ciclo.
async function obtenerIdCicloActivo(): Promise<number | null> {
  try {
    const response = await api.get('/ciclo-escolar');
    return response.data.find((c: any) => c.estado === 'activo')?.id_ciclo ?? null;
  } catch {
    return null;
  }
}

async function cargarGradosYSecciones() {
  try {
    const response = await api.get('/calificaciones/mis-grados');
    gradosDelUsuario.value = response.data;
  } catch {
    gradosDelUsuario.value = [];
  }
  try {
    const idCiclo = await obtenerIdCicloActivo();
    if (!idCiclo) {
      seccionesCatalogo.value = [];
      return;
    }
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCiclo } });
    seccionesCatalogo.value = response.data.map((gs: any) => ({
      id_grado_seccion: gs.id_grado_seccion,
      id_grado: gs.id_grado,
      nombre: gs.seccion,
      estado: gs.estado,
    }));
  } catch {
    seccionesCatalogo.value = [];
  }
}

const puedeBoleta = () => permisosService.puede(MODULO, 'Reporte-Boleta');
const puedeGrado = () => permisosService.puede(MODULO, 'Reporte-Grado');

onMounted(() => {
  if (puedeBoleta()) {
    cargarCatalogoAlumnos();
  }
  if (puedeGrado()) {
    cargarGradosYSecciones();
  }
});

const refModalReporteCalificaciones = ref<InstanceType<typeof ModalReporteCalificaciones> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteCalificaciones(filtros: FiltrosReporteCalificaciones) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response =
      filtros.modo === 'estudiante'
        ? await api.get('/calificaciones/reportes/boleta', {
            params: { idInscripcion: filtros.idInscripcion, fechaGeneracion },
            responseType: 'blob',
          })
        : await api.get('/calificaciones/reportes/grado', {
            params: {
              idGradoSeccion: filtros.idGradoSeccion,
              bimestre: filtros.bimestre ?? undefined,
              fechaGeneracion,
            },
            responseType: 'blob',
          });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      (filtros.modo === 'estudiante' ? 'boleta-calificaciones.pdf' : 'reporte-calificaciones.pdf');

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteCalificaciones.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="puedeBoleta() || puedeGrado()" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-journal-text icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Calificaciones</h2>
          <p class="text-secondary small mb-0">
            Boleta de un alumno o listado de calificaciones de un grado y sección completo.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteCalificaciones')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteCalificaciones
      ref="refModalReporteCalificaciones"
      :catalogo-alumnos="catalogoAlumnos"
      :grados-del-usuario="gradosDelUsuario"
      :secciones-catalogo="seccionesCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteCalificaciones"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
