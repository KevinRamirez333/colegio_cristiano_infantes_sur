<script setup lang="ts">
import { onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob, sanearParteNombreArchivo } from '@/utils/descargaBlob';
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

// El backend arma un nombre descriptivo (ver horarios.reporte.ts), pero el navegador no
// puede leer el header Content-Disposition en este proyecto (CORS no lo expone), así
// que extraerNombreArchivo() siempre devuelve null aquí — este es el nombre de
// respaldo real que se termina usando, calculado con los mismos catálogos que ya carga
// esta tarjeta en vez de un texto fijo.
function nombreArchivoDefectoHorario(filtros: FiltrosReporteHorario): string {
  if (filtros.tipo === 'docente') {
    const docente = docentesCatalogo.value.find((d) => d.id_empleado === filtros.idDocente);
    const nombre = docente ? `${docente.nombre}-${docente.apellido}` : 'docente';
    return `horario-docente-${sanearParteNombreArchivo(nombre)}.pdf`;
  }
  const grado = gradosCatalogo.value.find((g) => g.id_grado === filtros.idGrado);
  const base = grado
    ? `${sanearParteNombreArchivo(grado.grado.toLowerCase())}-${sanearParteNombreArchivo(grado.nivel.toLowerCase())}`
    : 'grado';
  const sufijo = filtros.idGradoSeccion === null ? '-todas-secciones' : '';
  return `horario-${base}${sufijo}.pdf`;
}

async function generarReporteHorarios(filtros: FiltrosReporteHorario) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/horarios/reportes', {
      params: {
        tipo: filtros.tipo,
        idGrado: filtros.idGrado ?? undefined,
        idGradoSeccion: filtros.idGradoSeccion ?? undefined,
        idDocente: filtros.idDocente ?? undefined,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? nombreArchivoDefectoHorario(filtros);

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
