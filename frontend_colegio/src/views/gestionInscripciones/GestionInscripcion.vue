<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import CrearInscripcion from './CrearInscripcion.vue';
import EditarTrasladoInscripcion from './EditarTrasladoInscripcion.vue';
import ObservacionesInscripcion from './ObservacionesInscripcion.vue';
import ModalReporteAlumnosInscritos from '@/views/gestionReportes/reportesAcademicos/reportesAlumnosInscritos/ModalReporteAlumnosInscritos.vue';
import type {
  FiltrosReporteAlumnosInscritos,
  GradoOpcionReporte,
  SeccionCatalogoReporte,
} from '@/views/gestionReportes/reportesAcademicos/reportesAlumnosInscritos/tipos';
import type {
  AlumnoParaInscripcion,
  DatosCambioSeccion,
  DatosNuevaInscripcion,
  Inscripcion,
  SeccionParaInscripcion,
  TrasladoInscripcion,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const inscripciones = ref<Inscripcion[]>([]);
const alumnos = ref<AlumnoParaInscripcion[]>([]);
const secciones = ref<SeccionParaInscripcion[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarInscripciones() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/inscripciones');
    inscripciones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las asignaciones';
  } finally {
    cargando.value = false;
  }
}

// Catálogos de apoyo para los buscadores de los modales; no se gatean por permiso de
// "ver" porque son insumo del formulario, no el listado principal (mismo criterio que
// cargarAsignacionesDisponibles en GestionHorario.vue).
async function cargarAlumnosDisponibles() {
  try {
    const response = await api.get('/alumnos/selector');
    alumnos.value = response.data;
  } catch (err) {
    // Si falla, el buscador de CrearInscripcion simplemente queda sin opciones.
  }
}

// El ciclo activo se resuelve aquí (no hay selector: Inscripciones siempre trabaja
// sobre el ciclo activo) para poder pedir el catálogo de grado+sección de ESE ciclo.
async function obtenerIdCicloActivo(): Promise<number | null> {
  try {
    const response = await api.get('/ciclo-escolar');
    return response.data.find((c: any) => c.estado === 'activo')?.id_ciclo ?? null;
  } catch {
    return null;
  }
}

// Este catálogo no es el listado plano de /secciones (el catálogo de nombres "A"/"B"/"C"):
// es la combinación grado+sección del ciclo activo (grado_seccion), la única forma de
// saber qué secciones ofrece CADA grado este ciclo. Por eso se pide a /asignacion-secciones
// y no a /secciones.
async function cargarSeccionesDisponibles() {
  try {
    const idCiclo = await obtenerIdCicloActivo();
    if (!idCiclo) {
      secciones.value = [];
      return;
    }
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCiclo } });
    secciones.value = response.data.map((gs: any) => ({
      id_grado_seccion: gs.id_grado_seccion,
      id_grado: gs.id_grado,
      grado: gs.grado,
      nombre: gs.seccion,
      capacidad: gs.capacidad,
      inscritos: gs.inscritos,
      estado: gs.estado,
    }));
  } catch (err) {
    // ver comentario de arriba
  }
}

// Catálogos propios del modal de reporte (Grado con id_grado numérico y Sección con
// id_grado): el catálogo de secciones que ya carga esta pantalla (`secciones`) no
// alcanza porque SeccionParaInscripcion no trae id_grado (solo el nombre del grado ya
// resuelto), y el selector Grado→Sección del reporte sí lo necesita para filtrar.
const gradosCatalogoReporte = ref<GradoOpcionReporte[]>([]);
async function cargarGradosCatalogoReporte() {
  try {
    const response = await api.get('/grados/selector');
    gradosCatalogoReporte.value = response.data.map((g: any) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }));
  } catch {
    gradosCatalogoReporte.value = [];
  }
}

// Igual que cargarSeccionesDisponibles: no es el listado plano de /secciones, es la
// combinación grado+sección del ciclo activo (grado_seccion).
const seccionesCatalogoReporte = ref<SeccionCatalogoReporte[]>([]);
async function cargarSeccionesCatalogoReporte() {
  try {
    const idCiclo = await obtenerIdCicloActivo();
    if (!idCiclo) {
      seccionesCatalogoReporte.value = [];
      return;
    }
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCiclo } });
    seccionesCatalogoReporte.value = response.data.map((gs: any) => ({
      id_grado_seccion: gs.id_grado_seccion,
      id_grado: gs.id_grado,
      nombre: gs.seccion,
      estado: gs.estado,
    }));
  } catch {
    seccionesCatalogoReporte.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('inscripciones', 'ver')) {
    cargarInscripciones();
  }
  cargarAlumnosDisponibles();
  cargarSeccionesDisponibles();
  if (permisosService.puede('inscripciones', 'reporte-alumnos')) {
    cargarGradosCatalogoReporte();
    cargarSeccionesCatalogoReporte();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const inscripcionSeleccionada = ref<Inscripcion | null>(null);
const refCrearInscripcion = ref<InstanceType<typeof CrearInscripcion> | null>(null);
const refEditarTrasladoInscripcion = ref<InstanceType<typeof EditarTrasladoInscripcion> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const inscripcionParaDesactivar = ref<Inscripcion | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);
const inscripcionParaObservaciones = ref<Inscripcion | null>(null);
const trasladosInscripcion = ref<TrasladoInscripcion[]>([]);
const cargandoTraslados = ref(false);
const errorTraslados = ref<string | null>(null);
const refObservacionesInscripcion = ref<InstanceType<typeof ObservacionesInscripcion> | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const inscripcionesFiltradas = computed(() =>
  inscripciones.value.filter((i) => {
    const texto = `${i.alumno} ${i.nivel} ${i.grado} ${i.seccion} ${i.ciclo}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || i.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => inscripciones.value.filter((i) => i.estado === 'activo').length);
const totalInactivos = computed(() => inscripciones.value.filter((i) => i.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Asignaciones Activas', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Asignaciones Inactivas', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Asignaciones', valor: inscripciones.value.length, icono: 'bi-clipboard-check', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

// El catálogo ya viene filtrado a alumnos activos (GET /alumnos/selector). Solo se excluye
// en el buscador de creación a quien ya tenga una inscripción activa este ciclo (el backend
// igual lo bloquea; esto es solo para no confundir al usuario mostrando a alguien ya inscrito).
const alumnosDisponiblesParaCrear = computed(() =>
  alumnos.value.filter((a) => !inscripciones.value.some((i) => i.id_alumno === a.id_alumno && i.estado === 'activo')),
);

const seccionesActivas = computed(() => secciones.value.filter((s) => s.estado === 'activo'));

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearInscripcion');
}

function abrirEdicion(inscripcion: Inscripcion) {
  errorEdicion.value = null;
  inscripcionSeleccionada.value = inscripcion;
  abrirModal('modalEditarTrasladoInscripcion');
}

function abrirObservaciones(inscripcion: Inscripcion) {
  errorTraslados.value = null;
  inscripcionParaObservaciones.value = inscripcion;
  abrirModal('modalObservacionesInscripcion');
  cargarTraslados(inscripcion.id_inscripcion);
}

async function cargarTraslados(idInscripcion: number) {
  cargandoTraslados.value = true;
  errorTraslados.value = null;

  try {
    const response = await api.get(`/inscripciones/${idInscripcion}/traslados`);
    trasladosInscripcion.value = response.data;
  } catch (err) {
    errorTraslados.value = 'No se pudo cargar el historial de traslados';
  } finally {
    cargandoTraslados.value = false;
  }
}

async function onGuardarInscripcion(datos: DatosNuevaInscripcion) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/inscripciones', datos);
    refCrearInscripcion.value?.cerrar();
    // El cupo de las secciones cambió; se vuelven a pedir porque solo se cargaban al abrir la pantalla.
    await Promise.all([cargarInscripciones(), cargarSeccionesDisponibles()]);
    refAvisoExito.value?.mostrar('Asignación registrada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar la asignación';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onCambiarSeccion(datos: DatosCambioSeccion) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/inscripciones/${datos.id_inscripcion}`, {
      id_grado_seccion: datos.id_grado_seccion,
      motivo: datos.motivo,
      fecha_traslado: datos.fecha_traslado,
    });
    refEditarTrasladoInscripcion.value?.cerrar();
    await Promise.all([cargarInscripciones(), cargarSeccionesDisponibles()]);
    refAvisoExito.value?.mostrar('Sección actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo cambiar la sección';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteAlumnosInscritos = ref<InstanceType<typeof ModalReporteAlumnosInscritos> | null>(null);
const generandoReporteAlumnos = ref(false);
const errorReporteAlumnos = ref<string | null>(null);

async function generarReporteAlumnosInscritos(filtros: FiltrosReporteAlumnosInscritos) {
  errorReporteAlumnos.value = null;
  generandoReporteAlumnos.value = true;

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
    errorReporteAlumnos.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporteAlumnos.value = false;
  }
}

async function activarInscripcion(inscripcion: Inscripcion) {
  idCambiandoEstado.value = inscripcion.id_inscripcion;
  error.value = '';

  try {
    await api.patch(`/inscripciones/${inscripcion.id_inscripcion}/estado`, { activo: true });
    await Promise.all([cargarInscripciones(), cargarSeccionesDisponibles()]);
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la asignación';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar una inscripción no pide confirmación ni motivo (acción de bajo riesgo);
// desactivarla sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoInscripcion(inscripcion: Inscripcion) {
  if (inscripcion.estado === 'activo') {
    errorDesactivacion.value = null;
    inscripcionParaDesactivar.value = inscripcion;
    abrirModal('modalConfirmarDesactivarInscripcion');
    return;
  }
  activarInscripcion(inscripcion);
}

// El backend exige el motivo y lo guarda en la bitácora junto con la inscripción y la fecha.
async function confirmarDesactivacionInscripcion(datos: { motivo: string }) {
  if (!inscripcionParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/inscripciones/${inscripcionParaDesactivar.value.id_inscripcion}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await Promise.all([cargarInscripciones(), cargarSeccionesDisponibles()]);
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar la asignación';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-inscripciones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Asignación de estudiantes</h1>
        <p class="text-secondary mb-0">Asignar alumnos a una sección del ciclo escolar activo y trasladarlos entre secciones.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('inscripciones', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por alumno, grado o sección…" anchoMaximo="320px" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('inscripciones', 'reporte-alumnos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteAlumnosInscritos')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('inscripciones', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-person-plus me-1"></i>Nueva asignación
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('inscripciones', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de asignaciones.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="inscripcionesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="8"
        nombre-entidad-plural="asignaciones"
        :total-sin-filtrar="inscripciones.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Alumno</th>
            <th>Grado</th>
            <th>Nivel</th>
            <th>Sección</th>
            <th>Fecha de Asignación</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: inscripcion }">
          <tr>
            <td class="fw-semibold text-dark">{{ inscripcion.alumno }}</td>
            <td class="text-capitalize">{{ inscripcion.grado }}</td>
            <td class="text-capitalize">{{ inscripcion.nivel }}</td>
            <td>{{ inscripcion.seccion }}</td>
            <td>{{ formatearFecha(inscripcion.fecha_inscripcion) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="inscripcion.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ inscripcion.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('inscripciones', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Observaciones"
                  @click="abrirObservaciones(inscripcion)"
                >
                  <i class="bi bi-clock-history"></i>
                </button>
                <button
                  v-if="permisosService.puede('inscripciones', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Cambiar de sección"
                  @click="abrirEdicion(inscripcion)"
                >
                  <i class="bi bi-arrow-left-right"></i>
                </button>
                <button
                  v-if="permisosService.puede('inscripciones', inscripcion.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="inscripcion.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === inscripcion.id_inscripcion"
                  @click="solicitarCambioEstadoInscripcion(inscripcion)"
                >
                  <i class="bi" :class="inscripcion.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearInscripcion
      ref="refCrearInscripcion"
      :alumnos-disponibles="alumnosDisponiblesParaCrear"
      :secciones-disponibles="seccionesActivas"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarInscripcion"
    />

    <EditarTrasladoInscripcion
      ref="refEditarTrasladoInscripcion"
      :inscripcion="inscripcionSeleccionada"
      :secciones-disponibles="seccionesActivas"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onCambiarSeccion"
    />

    <ObservacionesInscripcion
      ref="refObservacionesInscripcion"
      :inscripcion="inscripcionParaObservaciones"
      :traslados="trasladosInscripcion"
      :cargando="cargandoTraslados"
      :error="errorTraslados"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarInscripcion"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Asignación"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el alumno se retiró del colegio"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó la asignación."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionInscripcion"
    >
      <p v-if="inscripcionParaDesactivar" class="mb-0">
        ¿Deseas desactivar la asignación de <strong>{{ inscripcionParaDesactivar.alumno }}</strong
        >? Podrás reactivarla más adelante.
      </p>
    </ModalAnularConMotivo>

    <ModalReporteAlumnosInscritos
      ref="refModalReporteAlumnosInscritos"
      :grados-catalogo="gradosCatalogoReporte"
      :secciones-catalogo="seccionesCatalogoReporte"
      :guardando="generandoReporteAlumnos"
      :error="errorReporteAlumnos"
      @generar="generarReporteAlumnosInscritos"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-inscripciones {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-inscripciones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-inscripciones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-inscripciones .form-control:focus,
.pagina-inscripciones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-inscripciones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
