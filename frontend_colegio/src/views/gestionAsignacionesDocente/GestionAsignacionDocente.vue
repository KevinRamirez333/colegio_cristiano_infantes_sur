<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CrearAsignacionDocente from './CrearAsignacionDocente.vue';
import EditarAsignacionDocente from './EditarAsignacionDocente.vue';
import type {
  AsignacionDocente,
  CatedraticoDisponible,
  DatosEdicionAsignacion,
  DatosNuevaAsignacion,
  GradoDisponible,
  MateriaDisponible,
  SeccionDisponible,
} from './tipos';
import { abrirModal } from '@/utils/modal';

const asignaciones = ref<AsignacionDocente[]>([]);
const catedraticosDisponibles = ref<CatedraticoDisponible[]>([]);
const materiasDisponibles = ref<MateriaDisponible[]>([]);
const gradosDisponibles = ref<GradoDisponible[]>([]);
const seccionesDisponibles = ref<SeccionDisponible[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarAsignaciones() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/asignaciones-docente');
    asignaciones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las asignaciones de catedráticos';
  } finally {
    cargando.value = false;
  }
}

// Catálogos de apoyo para los formularios: si alguno falla, ese <select>/buscador
// simplemente queda vacío y no bloquea el resto de la pantalla.
async function cargarCatedraticosDisponibles() {
  try {
    const response = await api.get('/catedraticos');
    catedraticosDisponibles.value = (response.data as CatedraticoDisponible[]).filter(
      (c) => c.estado === 'activo',
    );
  } catch (err) {
    // ver comentario de arriba
  }
}

async function cargarMateriasDisponibles() {
  try {
    const response = await api.get('/materias');
    materiasDisponibles.value = (response.data as MateriaDisponible[]).filter((m) => m.estado === 'activo');
  } catch (err) {
    // ver comentario de arriba
  }
}

async function cargarGradosDisponibles() {
  try {
    const response = await api.get('/grados');
    gradosDisponibles.value = (response.data as GradoDisponible[]).filter((g) => g.estado === 'activo');
  } catch (err) {
    // ver comentario de arriba
  }
}

async function cargarSeccionesDisponibles() {
  try {
    const response = await api.get('/secciones');
    seccionesDisponibles.value = (response.data as SeccionDisponible[]).filter((s) => s.estado === 'activo');
  } catch (err) {
    // ver comentario de arriba
  }
}

onMounted(() => {
  if (permisosService.puede('asignaciones docente', 'ver')) {
    cargarAsignaciones();
  }
  cargarCatedraticosDisponibles();
  cargarMateriasDisponibles();
  cargarGradosDisponibles();
  cargarSeccionesDisponibles();
});

const busqueda = ref('');
const filtroEstado = ref('');
const asignacionSeleccionada = ref<AsignacionDocente | null>(null);
const refCrearAsignacion = ref<InstanceType<typeof CrearAsignacionDocente> | null>(null);
const refEditarAsignacion = ref<InstanceType<typeof EditarAsignacionDocente> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const asignacionesFiltradas = computed(() =>
  asignaciones.value.filter((a) => {
    const texto = `${a.catedratico} ${a.materia} ${a.grado} ${a.seccion}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || a.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivas = computed(() => asignaciones.value.filter((a) => a.estado === 'activo').length);
const totalInactivas = computed(() => asignaciones.value.filter((a) => a.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Asignaciones Activas', valor: totalActivas.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Asignaciones Inactivas', valor: totalInactivas.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Asignaciones', valor: asignaciones.value.length, icono: 'bi-easel', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearAsignacionDocente');
}

function abrirEdicion(asignacion: AsignacionDocente) {
  errorEdicion.value = null;
  asignacionSeleccionada.value = asignacion;
  abrirModal('modalEditarAsignacionDocente');
}

async function onGuardarAsignacion(datos: DatosNuevaAsignacion) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/asignaciones-docente', datos);
    refCrearAsignacion.value?.cerrar();
    await cargarAsignaciones();
    refAvisoExito.value?.mostrar('Asignación creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la asignación';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarAsignacion(datos: DatosEdicionAsignacion) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/asignaciones-docente/${datos.id_asignacion}`, {
      id_empleado: datos.id_empleado,
      id_materia: datos.id_materia,
      id_grado: datos.id_grado,
      id_seccion: datos.id_seccion,
    });
    refEditarAsignacion.value?.cerrar();
    await cargarAsignaciones();
    refAvisoExito.value?.mostrar('Asignación actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la asignación';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoAsignacion(asignacion: AsignacionDocente) {
  idCambiandoEstado.value = asignacion.id_asignacion;
  error.value = '';

  try {
    const activo = asignacion.estado !== 'activo';
    await api.patch(`/asignaciones-docente/${asignacion.id_asignacion}/estado`, { activo });
    await cargarAsignaciones();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la asignación';
  } finally {
    idCambiandoEstado.value = null;
  }
}
</script>

<template>
  <div class="pagina-asignaciones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Asignación de Cátedras</h1>
        <p class="text-secondary mb-0">
          Asignar catedráticos a una materia, grado y sección del ciclo escolar activo.
        </p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('asignaciones docente', 'ver')" class="d-flex flex-wrap gap-2">
          <div class="input-group" style="max-width: 320px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por catedrático, materia, grado o sección…"
            />
          </div>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activas</option>
            <option value="inactivo">Inactivas</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('asignaciones docente', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nueva Asignación
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('asignaciones docente', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de asignaciones de catedráticos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="asignacionesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="asignaciones"
        etiqueta-activos="Activas"
        etiqueta-inactivos="Inactivas"
        :total-sin-filtrar="asignaciones.length"
        :total-activos="totalActivas"
        :total-inactivos="totalInactivas"
      >
        <template #encabezado>
          <tr>
            <th>Catedrático</th>
            <th>Materia</th>
            <th>Grado</th>
            <th>Sección</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: asignacion }">
          <tr>
            <td class="fw-semibold text-dark">{{ asignacion.catedratico }}</td>
            <td class="text-capitalize">{{ asignacion.materia }}</td>
            <td class="text-capitalize">{{ asignacion.grado }}</td>
            <td>{{ asignacion.seccion }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="asignacion.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ asignacion.estado === 'activo' ? 'ACTIVA' : 'INACTIVA' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('asignaciones docente', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(asignacion)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('asignaciones docente', asignacion.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="asignacion.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === asignacion.id_asignacion"
                  @click="alternarEstadoAsignacion(asignacion)"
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

    <CrearAsignacionDocente
      ref="refCrearAsignacion"
      :catedraticos="catedraticosDisponibles"
      :materias="materiasDisponibles"
      :grados="gradosDisponibles"
      :secciones="seccionesDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarAsignacion"
    />

    <EditarAsignacionDocente
      ref="refEditarAsignacion"
      :asignacion="asignacionSeleccionada"
      :catedraticos="catedraticosDisponibles"
      :materias="materiasDisponibles"
      :grados="gradosDisponibles"
      :secciones="seccionesDisponibles"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarAsignacion"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-asignaciones {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-asignaciones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-asignaciones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-asignaciones .form-control:focus,
.pagina-asignaciones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-asignaciones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
