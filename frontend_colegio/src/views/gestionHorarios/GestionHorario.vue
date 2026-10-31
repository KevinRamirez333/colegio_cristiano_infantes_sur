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
import CrearHorario from './CrearHorario.vue';
import EditarHorario from './EditarHorario.vue';
import ModalReporteHorario from './ModalReporteHorario.vue';
import type {
  AsignacionParaHorario,
  DatosEdicionHorario,
  DatosNuevoHorario,
  DocenteOpcionReporte,
  FiltrosReporteHorario,
  GradoOpcionReporte,
  Horario,
  SeccionCatalogoReporte,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob, sanearParteNombreArchivo } from '@/utils/descargaBlob';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

const horarios = ref<Horario[]>([]);
const asignacionesDisponibles = ref<AsignacionParaHorario[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarHorarios() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/horarios');
    horarios.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los horarios';
  } finally {
    cargando.value = false;
  }
}

// Solo las asignaciones activas del ciclo activo se ofrecen para armarles un
// horario; si falla, el formulario simplemente queda sin opciones.
async function cargarAsignacionesDisponibles() {
  try {
    const response = await api.get('/asignaciones-docente');
    asignacionesDisponibles.value = (response.data as (AsignacionParaHorario & { estado: string })[]).filter(
      (a) => a.estado === 'activo',
    );
  } catch (err) {
    // ver comentario de arriba
  }
}

const gradosCatalogo = ref<GradoOpcionReporte[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados/selector');
    gradosCatalogo.value = response.data.map((g: any) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }));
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
    const response = await api.get('/catedraticos/selector');
    docentesCatalogo.value = response.data;
  } catch {
    docentesCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('horarios', 'ver')) {
    cargarHorarios();
  }
  cargarAsignacionesDisponibles();
  if (permisosService.puede('horarios', 'reporte-horarios')) {
    cargarGrados();
    cargarSecciones();
    cargarDocentes();
  }
});

const busqueda = ref('');
const filtroDia = ref('');
const filtroEstado = ref('');
const horarioSeleccionado = ref<Horario | null>(null);
const refCrearHorario = ref<InstanceType<typeof CrearHorario> | null>(null);
const refEditarHorario = ref<InstanceType<typeof EditarHorario> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const horarioParaDesactivar = ref<Horario | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const horariosFiltrados = computed(() =>
  horarios.value.filter((h) => {
    const texto = `${h.catedratico} ${h.materia} ${h.grado} ${h.nivel} ${h.seccion}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideDia = !filtroDia.value || h.dia === filtroDia.value;
    const coincideEstado = !filtroEstado.value || h.estado === filtroEstado.value;
    return coincideTexto && coincideDia && coincideEstado;
  }),
);

const totalActivos = computed(() => horarios.value.filter((h) => h.estado === 'activo').length);
const totalInactivos = computed(() => horarios.value.filter((h) => h.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Horarios Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Horarios Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Horarios', valor: horarios.value.length, icono: 'bi-calendar3', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearHorario');
}

function abrirEdicion(horario: Horario) {
  errorEdicion.value = null;
  horarioSeleccionado.value = horario;
  abrirModal('modalEditarHorario');
}

async function onGuardarHorario(datos: DatosNuevoHorario) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/horarios', datos);
    refCrearHorario.value?.cerrar();
    await cargarHorarios();
    refAvisoExito.value?.mostrar('Horario creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el horario';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarHorario(datos: DatosEdicionHorario) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/horarios/${datos.id_horario}`, {
      dia: datos.dia,
      hora_inicio: datos.hora_inicio,
      hora_fin: datos.hora_fin,
    });
    refEditarHorario.value?.cerrar();
    await cargarHorarios();
    refAvisoExito.value?.mostrar('Horario actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el horario';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteHorario = ref<InstanceType<typeof ModalReporteHorario> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

// El backend arma un nombre descriptivo (ver horarios.reporte.ts), pero el navegador no
// puede leer el header Content-Disposition en este proyecto (CORS no lo expone), así
// que extraerNombreArchivo() siempre devuelve null aquí — este es el nombre de
// respaldo real que se termina usando, calculado con los mismos catálogos que ya carga
// esta pantalla en vez de un texto fijo.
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

async function activarHorario(horario: Horario) {
  idCambiandoEstado.value = horario.id_horario;
  error.value = '';

  try {
    await api.patch(`/horarios/${horario.id_horario}/estado`, { activo: true });
    await cargarHorarios();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del horario';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un horario no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoHorario(horario: Horario) {
  if (horario.estado === 'activo') {
    errorDesactivacion.value = null;
    horarioParaDesactivar.value = horario;
    abrirModal('modalConfirmarDesactivarHorario');
    return;
  }
  activarHorario(horario);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el horario y la fecha.
async function confirmarDesactivacionHorario(datos: { motivo: string }) {
  if (!horarioParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/horarios/${horarioParaDesactivar.value.id_horario}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarHorarios();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el horario';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-horarios min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Horarios</h1>
        <p class="text-secondary mb-0">
          Asignar día y hora a las cátedras del ciclo escolar activo, sin chocar el horario de un mismo catedrático.
        </p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('horarios', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por catedrático, materia, grado, nivel o sección…" anchoMaximo="320px" />
          <select v-model="filtroDia" class="form-select" style="max-width: 160px">
            <option value="">Todos los días</option>
            <option v-for="dia in DIAS" :key="dia" :value="dia">{{ dia }}</option>
          </select>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('horarios', 'reporte-horarios')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteHorario')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('horarios', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Horario
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('horarios', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de horarios.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="horariosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="8"
        nombre-entidad-plural="horarios"
        :total-sin-filtrar="horarios.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Catedrático</th>
            <th>Materia</th>
            <th>Nivel</th>
            <th>Grado</th>
            <th>Sección</th>
            <th>Día</th>
            <th>Horario</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: horario }">
          <tr>
            <td class="fw-semibold text-dark">{{ horario.catedratico }}</td>
            <td class="text-capitalize">{{ horario.materia }}</td>
            <td class="text-capitalize">{{ horario.nivel }}</td>
            <td class="text-capitalize">{{ horario.grado }}</td>
            <td>{{ horario.seccion }}</td>
            <td>{{ horario.dia }}</td>
            <td class="text-nowrap">{{ horario.hora_inicio.slice(0, 5) }} – {{ horario.hora_fin.slice(0, 5) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="horario.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ horario.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('horarios', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(horario)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('horarios', horario.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="horario.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === horario.id_horario"
                  @click="solicitarCambioEstadoHorario(horario)"
                >
                  <i class="bi" :class="horario.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearHorario
      ref="refCrearHorario"
      :asignaciones="asignacionesDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarHorario"
    />

    <EditarHorario
      ref="refEditarHorario"
      :horario="horarioSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarHorario"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarHorario"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Horario"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. la clase se movió a otro día"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el horario."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionHorario"
    >
      <p v-if="horarioParaDesactivar" class="mb-0">
        ¿Deseas desactivar el horario de <strong>{{ horarioParaDesactivar.catedratico }}</strong> ({{
          horarioParaDesactivar.dia
        }})? Podrás reactivarlo más adelante, siempre que no choque con otro horario.
      </p>
    </ModalAnularConMotivo>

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
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-horarios {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-horarios .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-horarios .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-horarios .form-control:focus,
.pagina-horarios .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-horarios thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
