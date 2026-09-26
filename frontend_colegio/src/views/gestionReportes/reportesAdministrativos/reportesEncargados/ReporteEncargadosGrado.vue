<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import ModalReporteEncargadosGrado from '@/views/gestionEncargados/ModalReporteEncargadosGrado.vue';
import type { FiltrosReporteEncargadosGrado, GradoOpcionReporte, SeccionCatalogoReporte } from '@/views/gestionEncargados/tipos';

// Tarjeta autocontenida: no duplica el reporte de encargados, reutiliza el mismo
// modal y el mismo permiso que ya existen en Gestión de Padres o Encargados, solo lo
// expone también desde el apartado de Reportería > Reportes Administrativos.
const MODULO = 'encargados';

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

// Este catálogo no es el listado plano de /secciones (el catálogo de nombres "A"/"B"/"C"):
// es la combinación grado+sección del ciclo activo (grado_seccion), la única forma de
// saber qué secciones ofrece CADA grado este ciclo. Por eso se pide a /asignacion-secciones
// y no a /secciones.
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

const puedeReporte = () => permisosService.puede(MODULO, 'reporte-contactos');

onMounted(() => {
  if (puedeReporte()) {
    cargarGrados();
    cargarSecciones();
  }
});

const refModalReporteEncargadosGrado = ref<InstanceType<typeof ModalReporteEncargadosGrado> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteEncargadosGrado(filtros: FiltrosReporteEncargadosGrado) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/encargados/reportes/contactos', {
      params: {
        idGrado: filtros.idGrado,
        idGradoSeccion: filtros.idGradoSeccion ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? `encargados-grado-${filtros.idGrado}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteEncargadosGrado.value?.cerrar();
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
          <h2 class="fs-6 fw-bold text-dark mb-1">Encargados de Alumnos</h2>
          <p class="text-secondary small mb-0">
            Datos de contacto de los encargados y los alumnos a su cargo, por grado o sección.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="btn btn-outline-primary shrink-0"
        @click="abrirModal('modalReporteEncargadosGrado')"
      >
        <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
      </button>
    </div>

    <ModalReporteEncargadosGrado
      ref="refModalReporteEncargadosGrado"
      :grados-catalogo="gradosCatalogo"
      :secciones-catalogo="seccionesCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteEncargadosGrado"
    />
  </div>
</template>

<style scoped>
.icono-reporte {
  font-size: 1.75rem;
  color: var(--bs-primary);
}
</style>
