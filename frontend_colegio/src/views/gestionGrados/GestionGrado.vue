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
import CrearGrado from './CrearGrado.vue';
import EditarGrado from './EditarGrado.vue';
import MateriasDeGrado from './MateriasDeGrado.vue';
import type {
  Grado,
  DatosEdicionGrado,
  DatosNuevoGrado,
  NivelDisponible,
  MateriaDeGrado,
  MateriaDisponible,
  DatosAsignarMateria,
  DatosDesactivarMateria,
} from './tipos';
import { abrirModal } from '@/utils/modal';

const grados = ref<Grado[]>([]);
const nivelesDisponibles = ref<NivelDisponible[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarGrados() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/grados');
    grados.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los grados';
  } finally {
    cargando.value = false;
  }
}

async function cargarNivelesDisponibles() {
  try {
    const response = await api.get('/niveles-educativos');
    nivelesDisponibles.value = (response.data as NivelDisponible[]).filter((nivel) => nivel.estado === 'activo');
  } catch (err) {
    // El catálogo de niveles es solo para poblar el <select> del formulario; si
    // falla, el select simplemente queda vacío y no bloquea el resto de la pantalla.
  }
}

const materiasDisponibles = ref<MateriaDisponible[]>([]);

async function cargarMateriasDisponibles() {
  try {
    const response = await api.get('/materias/selector');
    materiasDisponibles.value = response.data as MateriaDisponible[];
  } catch (err) {
    // El catálogo de materias es solo para poblar el buscador del modal de vinculación; si
    // falla, el buscador simplemente queda sin opciones y no bloquea el resto de la pantalla.
  }
}

onMounted(() => {
  if (permisosService.puede('grados', 'ver')) {
    cargarGrados();
  }
  cargarNivelesDisponibles();
  if (permisosService.puede('grados', 'gestionar-materias')) {
    cargarMateriasDisponibles();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const gradoSeleccionado = ref<Grado | null>(null);
const refCrearGrado = ref<InstanceType<typeof CrearGrado> | null>(null);
const refEditarGrado = ref<InstanceType<typeof EditarGrado> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const gradoParaDesactivar = ref<Grado | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const gradosFiltrados = computed(() =>
  grados.value.filter((g) => {
    const coincideTexto = g.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || g.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => grados.value.filter((g) => g.estado === 'activo').length);
const totalInactivos = computed(() => grados.value.filter((g) => g.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Grados Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Grados Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Grados', valor: grados.value.length, icono: 'bi-diagram-3', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearGrado');
}

function abrirEdicion(grado: Grado) {
  errorEdicion.value = null;
  gradoSeleccionado.value = grado;
  abrirModal('modalEditarGrado');
}

async function onGuardarGrado(datos: DatosNuevoGrado) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/grados', {
      id_nivel: datos.id_nivel,
      nombre: datos.nombre,
    });
    refCrearGrado.value?.cerrar();
    await cargarGrados();
    refAvisoExito.value?.mostrar('Grado creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el grado';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarGrado(datos: DatosEdicionGrado) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/grados/${datos.id_grado}`, {
      id_nivel: datos.id_nivel,
      nombre: datos.nombre,
    });
    refEditarGrado.value?.cerrar();
    await cargarGrados();
    refAvisoExito.value?.mostrar('Grado actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el grado';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarGrado(grado: Grado) {
  idCambiandoEstado.value = grado.id_grado;
  error.value = '';

  try {
    await api.patch(`/grados/${grado.id_grado}/estado`, { activo: true });
    await cargarGrados();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del grado';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un grado no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoGrado(grado: Grado) {
  if (grado.estado === 'activo') {
    errorDesactivacion.value = null;
    gradoParaDesactivar.value = grado;
    abrirModal('modalConfirmarDesactivarGrado');
    return;
  }
  activarGrado(grado);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el grado y la fecha.
async function confirmarDesactivacionGrado(datos: { motivo: string }) {
  if (!gradoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/grados/${gradoParaDesactivar.value.id_grado}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarGrados();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el grado';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

const refMateriasDeGrado = ref<InstanceType<typeof MateriasDeGrado> | null>(null);
const gradoSeleccionadoMaterias = ref<Grado | null>(null);
const materiasDelGrado = ref<MateriaDeGrado[]>([]);
const cargandoMateriasDelGrado = ref(false);
const guardandoMateriaDelGrado = ref(false);
const errorMateriasDelGrado = ref<string | null>(null);
const idDesactivandoMateriaDelGrado = ref<number | null>(null);

async function cargarMateriasDeGrado(idGrado: number) {
  cargandoMateriasDelGrado.value = true;
  errorMateriasDelGrado.value = null;

  try {
    const response = await api.get(`/grados/${idGrado}/materias`);
    materiasDelGrado.value = response.data;
  } catch (err) {
    errorMateriasDelGrado.value = 'No se pudieron cargar las materias vinculadas';
  } finally {
    cargandoMateriasDelGrado.value = false;
  }
}

function abrirMateriasDeGrado(grado: Grado) {
  errorMateriasDelGrado.value = null;
  gradoSeleccionadoMaterias.value = grado;
  materiasDelGrado.value = [];
  abrirModal('modalMateriasDeGrado');
  cargarMateriasDeGrado(grado.id_grado);
}

async function onAsignarMateria(datos: DatosAsignarMateria) {
  errorMateriasDelGrado.value = null;
  guardandoMateriaDelGrado.value = true;

  try {
    await api.put(`/grados/${datos.id_grado}/materias/${datos.id_materia}`);
    await cargarMateriasDeGrado(datos.id_grado);
  } catch (err: any) {
    errorMateriasDelGrado.value = err.response?.data?.message ?? 'No se pudo vincular la materia';
  } finally {
    guardandoMateriaDelGrado.value = false;
  }
}

async function onDesactivarMateria(datos: DatosDesactivarMateria) {
  idDesactivandoMateriaDelGrado.value = datos.id_materia;
  errorMateriasDelGrado.value = null;

  try {
    await api.patch(`/grados/${datos.id_grado}/materias/${datos.id_materia}/estado`);
    await cargarMateriasDeGrado(datos.id_grado);
  } catch (err: any) {
    errorMateriasDelGrado.value = err.response?.data?.message ?? 'No se pudo desvincular la materia';
  } finally {
    idDesactivandoMateriaDelGrado.value = null;
  }
}
</script>

<template>
  <div class="pagina-grados min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Grados</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los grados del catálogo maestro.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('grados', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('grados', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Grado
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('grados', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de grados.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="gradosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="4"
        nombre-entidad-plural="grados"
        :total-sin-filtrar="grados.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Nivel Educativo</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: grado }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ grado.nombre }}</td>
            <td class="text-capitalize">{{ grado.nivel }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="grado.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ grado.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('grados', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(grado)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('grados', grado.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="grado.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === grado.id_grado"
                  @click="solicitarCambioEstadoGrado(grado)"
                >
                  <i class="bi" :class="grado.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('grados', 'gestionar-materias')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Materias asignadas"
                  @click="abrirMateriasDeGrado(grado)"
                >
                  <i class="bi bi-journal-bookmark"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearGrado
      ref="refCrearGrado"
      :niveles="nivelesDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarGrado"
    />

    <EditarGrado
      ref="refEditarGrado"
      :grado="gradoSeleccionado"
      :niveles="nivelesDisponibles"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarGrado"
    />

    <MateriasDeGrado
      ref="refMateriasDeGrado"
      :grado="gradoSeleccionadoMaterias"
      :catalogo="materiasDisponibles"
      :vinculados="materiasDelGrado"
      :cargando="cargandoMateriasDelGrado"
      :guardando="guardandoMateriaDelGrado"
      :id-desactivando="idDesactivandoMateriaDelGrado"
      :error="errorMateriasDelGrado"
      @asignar="onAsignarMateria"
      @desactivar="onDesactivarMateria"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarGrado"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Grado"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el colegio ya no ofrece este grado"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el grado."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionGrado"
    >
      <p v-if="gradoParaDesactivar" class="mb-0">
        ¿Deseas desactivar el grado <strong>{{ gradoParaDesactivar.nombre }}</strong
        >? Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-grados {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-grados .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-grados .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-grados .form-control:focus,
.pagina-grados .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-grados thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
