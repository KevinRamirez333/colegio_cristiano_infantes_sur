<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteAlumnosInscritos from './ModalReporteAlumnosInscritos.vue';
import type { FiltrosReporteAlumnosInscritos, GradoOpcionReporte, SeccionCatalogoReporte } from './tipos';

const MODULO = 'Inscripciones';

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

// El catálogo de secciones ahora depende del ciclo activo (grado_seccion), no es
// más un listado plano de /secciones.
async function obtenerIdCicloActivo(): Promise<number | null> {
  try {
    const response = await api.get('/ciclo-escolar');
    return response.data.find((c: any) => c.estado === 'activo')?.id_ciclo ?? null;
  } catch {
    return null;
  }
}

const seccionesCatalogo = ref<SeccionCatalogoReporte[]>([]);
async function cargarSecciones() {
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

const puedeReporte = () => permisosService.puede(MODULO, 'Reporte-Alumnos');

onMounted(() => {
  if (puedeReporte()) {
    cargarGrados();
    cargarSecciones();
  }
});

const refModalReporteAlumnosInscritos = ref<InstanceType<typeof ModalReporteAlumnosInscritos> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteAlumnosInscritos(filtros: FiltrosReporteAlumnosInscritos) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/inscripciones/reportes/alumnos', {
      params: {
        idGrado: filtros.idGrado,
        idGradoSeccion: filtros.idGradoSeccion ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? 'alumnos-inscritos.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteAlumnosInscritos.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div v-if="puedeReporte()" class="card border-0 shadow-sm">
    <div class="card-body d-flex flex-wrap align-items-center justify-content-between gap-3 p-4">
      <div class="d-flex align-items-center gap-3">
        <i class="bi bi-people icono-reporte shrink-0"></i>
        <div>
          <h2 class="fs-6 fw-bold text-dark mb-1">Alumnos Inscritos</h2>
          <p class="text-secondary small mb-0">
            Listado de alumnos inscritos de un grado, por una sección puntual o todas a la vez.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteAlumnosInscritos')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteAlumnosInscritos
      ref="refModalReporteAlumnosInscritos"
      :grados-catalogo="gradosCatalogo"
      :secciones-catalogo="seccionesCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteAlumnosInscritos"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
