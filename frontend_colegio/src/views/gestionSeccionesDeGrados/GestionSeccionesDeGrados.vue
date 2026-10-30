<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import CrearAsignacionSeccion from './CrearAsignacionSeccion.vue';
import EditarCapacidadAsignacionSeccion from './EditarCapacidadAsignacionSeccion.vue';
import AlumnosDeSeccion from './AlumnosDeSeccion.vue';
import type {
  AlumnoDeSeccion,
  AsignacionSeccion,
  CicloOpcion,
  DatosEdicionCapacidad,
  DatosNuevaAsignacionSeccion,
  GradoDisponible,
  SeccionDisponible,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { ordenarGrados } from '@/utils/ordenGrados';

const MODULO = 'Asignacion-Secciones';

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

// Solo puede haber un ciclo activo a la vez, y las secciones siempre se vinculan
// a ese ciclo: no tiene caso ofrecerlo como selector, se muestra fijo (mismo
// criterio que Precios de Inscripción, ver feedback del 2026-09-28).
const cicloActivo = ref<CicloOpcion | null>(null);
const idCicloElegido = computed(() => cicloActivo.value?.id_ciclo ?? null);
const errorCiclos = ref('');

async function cargarCiclos() {
  errorCiclos.value = '';
  try {
    const response = await api.get('/ciclo-escolar');
    cicloActivo.value = response.data.find((c: CicloOpcion) => c.estado === 'activo') ?? null;
  } catch {
    errorCiclos.value = 'No se pudieron cargar los ciclos escolares';
  }
}

const gradosDisponibles = ref<GradoDisponible[]>([]);
async function cargarGradosDisponibles() {
  try {
    const response = await api.get('/grados/selector');
    gradosDisponibles.value = response.data as GradoDisponible[];
  } catch {
    gradosDisponibles.value = [];
  }
}

// Mismo orden (mayor a menor nivel académico) y remapeo de `nombre` a `grado` que
// usan los demás selectores del proyecto (ver ordenGrados.ts / ControlMensualidades.vue),
// para distinguir grados entre niveles en el <select> del modal de creación.
const gradosOrdenados = computed(() =>
  ordenarGrados(gradosDisponibles.value.map((g) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }))),
);

const seccionesDisponibles = ref<SeccionDisponible[]>([]);
async function cargarSeccionesDisponibles() {
  try {
    const response = await api.get('/secciones/selector');
    seccionesDisponibles.value = response.data as SeccionDisponible[];
  } catch {
    seccionesDisponibles.value = [];
  }
}

const asignaciones = ref<AsignacionSeccion[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarAsignaciones() {
  if (!idCicloElegido.value) {
    asignaciones.value = [];
    return;
  }
  cargando.value = true;
  error.value = '';
  try {
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: idCicloElegido.value } });
    asignaciones.value = response.data;
  } catch {
    error.value = 'No se pudieron cargar las secciones vinculadas a los grados';
  } finally {
    cargando.value = false;
  }
}

watch(idCicloElegido, cargarAsignaciones);

onMounted(async () => {
  await cargarCiclos();
  await Promise.all([cargarGradosDisponibles(), cargarSeccionesDisponibles(), cargarAsignaciones()]);
});

const busqueda = ref('');
const filtroEstado = ref('');

const asignacionesFiltradas = computed(() =>
  asignaciones.value.filter((a) => {
    const texto = `${a.grado} ${a.nivel} ${a.seccion}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || a.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => asignaciones.value.filter((a) => a.estado === 'activo').length);
const totalInactivos = computed(() => asignaciones.value.filter((a) => a.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Vínculos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Vínculos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total en este Ciclo', valor: asignaciones.value.length, icono: 'bi-diagram-2', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

const refCrear = ref<InstanceType<typeof CrearAsignacionSeccion> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearAsignacionSeccion');
}

async function onGuardarAsignacion(datos: DatosNuevaAsignacionSeccion) {
  if (!idCicloElegido.value) return;
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/asignacion-secciones', {
      id_grado: datos.id_grado,
      id_seccion: datos.id_seccion,
      id_ciclo: idCicloElegido.value,
      capacidad: datos.capacidad,
    });
    refCrear.value?.cerrar();
    await cargarAsignaciones();
    refAvisoExito.value?.mostrar('Sección vinculada correctamente al grado');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo vincular la sección';
  } finally {
    guardandoCreacion.value = false;
  }
}

const asignacionSeleccionada = ref<AsignacionSeccion | null>(null);
const refEditar = ref<InstanceType<typeof EditarCapacidadAsignacionSeccion> | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);

function abrirEdicion(asignacion: AsignacionSeccion) {
  errorEdicion.value = null;
  asignacionSeleccionada.value = asignacion;
  abrirModal('modalEditarCapacidadAsignacionSeccion');
}

async function onEditarCapacidad(datos: DatosEdicionCapacidad) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/asignacion-secciones/${datos.id_grado_seccion}/capacidad`, {
      capacidad: datos.capacidad,
      motivo: datos.motivo,
    });
    refEditar.value?.cerrar();
    await cargarAsignaciones();
    refAvisoExito.value?.mostrar('Capacidad actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la capacidad';
  } finally {
    guardandoEdicion.value = false;
  }
}

// --- Alumnos de la sección ---
const asignacionParaAlumnos = ref<AsignacionSeccion | null>(null);
const alumnosDeSeccion = ref<AlumnoDeSeccion[]>([]);
const cargandoAlumnos = ref(false);
const errorAlumnos = ref<string | null>(null);

async function abrirAlumnos(asignacion: AsignacionSeccion) {
  asignacionParaAlumnos.value = asignacion;
  alumnosDeSeccion.value = [];
  errorAlumnos.value = null;
  cargandoAlumnos.value = true;
  abrirModal('modalAlumnosDeSeccion');

  try {
    const response = await api.get(`/asignacion-secciones/${asignacion.id_grado_seccion}/alumnos`);
    alumnosDeSeccion.value = response.data;
  } catch (err: any) {
    errorAlumnos.value = err.response?.data?.message ?? 'No se pudieron cargar los alumnos de la sección';
  } finally {
    cargandoAlumnos.value = false;
  }
}

const idCambiandoEstado = ref<number | null>(null);
const asignacionParaDesactivar = ref<AsignacionSeccion | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

async function activarAsignacion(asignacion: AsignacionSeccion) {
  idCambiandoEstado.value = asignacion.id_grado_seccion;
  error.value = '';

  try {
    await api.patch(`/asignacion-secciones/${asignacion.id_grado_seccion}/estado`, { activo: true });
    await cargarAsignaciones();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un vínculo no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstado(asignacion: AsignacionSeccion) {
  if (asignacion.estado === 'activo') {
    errorDesactivacion.value = null;
    asignacionParaDesactivar.value = asignacion;
    abrirModal('modalConfirmarDesactivarAsignacionSeccion');
    return;
  }
  activarAsignacion(asignacion);
}

// El backend exige el motivo y lo guarda en la bitácora junto con la sección y la fecha.
async function confirmarDesactivacion(datos: { motivo: string }) {
  if (!asignacionParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/asignacion-secciones/${asignacionParaDesactivar.value.id_grado_seccion}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarAsignaciones();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar la sección';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-secciones-de-grados min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Asignación de Secciones</h1>
        <p class="text-secondary mb-0">
          Definir qué secciones ofrece cada grado en cada ciclo escolar, y con cuánta capacidad.
        </p>
      </div>

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver las secciones vinculadas a los grados.
      </div>

      <template v-else>
        <AvisoError :mensaje="errorCiclos" variante="pagina" />
        <AvisoError :mensaje="error" variante="pagina" />

        <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
          <div class="d-flex flex-wrap gap-2 align-items-end">
            <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por grado o sección…" />
            <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
              <option value="">Todos los estados</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Inactivos</option>
            </select>
          </div>
          <button
            v-if="permisosService.puede(MODULO, 'crear')"
            type="button"
            class="btn btn-primary"
            :disabled="!idCicloElegido"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Vincular Sección
          </button>
        </div>

        <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

        <TablaListado
          :items="asignacionesFiltradas"
          :cargando="cargando"
          :cantidad-columnas="6"
          nombre-entidad-plural="vínculos"
          :total-sin-filtrar="asignaciones.length"
          :total-activos="totalActivos"
          :total-inactivos="totalInactivos"
        >
          <template #encabezado>
            <tr>
              <th>Grado</th>
              <th>Nivel Educativo</th>
              <th>Sección</th>
              <th>Capacidad</th>
              <th>Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </template>
          <template #fila="{ item: asignacion }">
            <tr>
              <td class="text-capitalize fw-semibold text-dark">{{ asignacion.grado }}</td>
              <td class="text-capitalize">{{ asignacion.nivel }}</td>
              <td>{{ asignacion.seccion }}</td>
              <td>{{ asignacion.capacidad }}</td>
              <td>
                <span
                  class="badge rounded-pill"
                  :class="asignacion.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                >
                  {{ asignacion.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
                </span>
              </td>
              <td class="text-center">
                <div class="btn-group" role="group">
                  <button
                    v-if="permisosService.puede(MODULO, 'ver')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Ver alumnos"
                    @click="abrirAlumnos(asignacion)"
                  >
                    <i class="bi bi-people"></i>
                  </button>
                  <button
                    v-if="permisosService.puede(MODULO, 'editar')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Editar capacidad"
                    @click="abrirEdicion(asignacion)"
                  >
                    <i class="bi bi-pencil-square"></i>
                  </button>
                  <button
                    v-if="permisosService.puede(MODULO, asignacion.estado === 'activo' ? 'desactivar' : 'activar')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    :title="asignacion.estado === 'activo' ? 'Desactivar' : 'Activar'"
                    :disabled="idCambiandoEstado === asignacion.id_grado_seccion"
                    @click="solicitarCambioEstado(asignacion)"
                  >
                    <i class="bi" :class="asignacion.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                  </button>
                </div>
              </td>
            </tr>
          </template>
        </TablaListado>
      </template>
    </div>

    <CrearAsignacionSeccion
      ref="refCrear"
      :grados="gradosOrdenados"
      :secciones="seccionesDisponibles"
      :vinculadas="asignaciones"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarAsignacion"
    />

    <EditarCapacidadAsignacionSeccion
      ref="refEditar"
      :asignacion="asignacionSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarCapacidad"
    />

    <AlumnosDeSeccion
      :asignacion="asignacionParaAlumnos"
      :alumnos="alumnosDeSeccion"
      :cargando="cargandoAlumnos"
      :error="errorAlumnos"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarAsignacionSeccion"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Vínculo"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. este grado ya no ofrecerá esta sección este ciclo"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó la sección."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacion"
    >
      <p v-if="asignacionParaDesactivar" class="mb-0">
        ¿Deseas desactivar la sección <strong>{{ asignacionParaDesactivar.seccion }}</strong> del grado
        <strong>{{ asignacionParaDesactivar.grado }}</strong
        >? Podrás reactivarla más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
.pagina-secciones-de-grados {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pagina-secciones-de-grados .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-secciones-de-grados .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-secciones-de-grados .form-control:focus,
.pagina-secciones-de-grados .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-secciones-de-grados thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
