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
import CrearEditorial from './CrearEditorial.vue';
import EditarEditorial from './EditarEditorial.vue';
import type { DatosEdicionEditorial, DatosNuevaEditorial, Editorial } from './tipos';
import { abrirModal } from '@/utils/modal';

const MODULO = 'Editoriales';

const editoriales = ref<Editorial[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarEditoriales() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/editoriales');
    editoriales.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las editoriales';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'ver')) {
    cargarEditoriales();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const editorialSeleccionada = ref<Editorial | null>(null);
const refCrearEditorial = ref<InstanceType<typeof CrearEditorial> | null>(null);
const refEditarEditorial = ref<InstanceType<typeof EditarEditorial> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const editorialParaDesactivar = ref<Editorial | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const editorialesFiltradas = computed(() =>
  editoriales.value.filter((e) => {
    const coincideTexto = e.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => editoriales.value.filter((e) => e.estado === 'activo').length);
const totalInactivos = computed(() => editoriales.value.filter((e) => e.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Editoriales Activas', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Editoriales Inactivas', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Editoriales', valor: editoriales.value.length, icono: 'bi-building', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearEditorial');
}

function abrirEdicion(editorial: Editorial) {
  errorEdicion.value = null;
  editorialSeleccionada.value = editorial;
  abrirModal('modalEditarEditorial');
}

async function onGuardarEditorial(datos: DatosNuevaEditorial) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/editoriales', {
      nombre: datos.nombre,
    });
    refCrearEditorial.value?.cerrar();
    await cargarEditoriales();
    refAvisoExito.value?.mostrar('Editorial creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la editorial';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarEditorial(datos: DatosEdicionEditorial) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/editoriales/${datos.id_editorial}`, {
      nombre: datos.nombre,
    });
    refEditarEditorial.value?.cerrar();
    await cargarEditoriales();
    refAvisoExito.value?.mostrar('Editorial actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la editorial';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarEditorial(editorial: Editorial) {
  idCambiandoEstado.value = editorial.id_editorial;
  error.value = '';

  try {
    await api.patch(`/editoriales/${editorial.id_editorial}/estado`, { activo: true });
    await cargarEditoriales();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la editorial';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar una editorial no pide confirmación ni motivo (acción de bajo riesgo); desactivarla
// sí, mismo criterio que gestionTallas.
function solicitarCambioEstadoEditorial(editorial: Editorial) {
  if (editorial.estado === 'activo') {
    errorDesactivacion.value = null;
    editorialParaDesactivar.value = editorial;
    abrirModal('modalConfirmarDesactivarEditorial');
    return;
  }
  activarEditorial(editorial);
}

// El backend exige el motivo y lo guarda en la bitácora junto con la editorial y la fecha.
async function confirmarDesactivacionEditorial(datos: { motivo: string }) {
  if (!editorialParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/editoriales/${editorialParaDesactivar.value.id_editorial}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarEditoriales();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar la editorial';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-editoriales min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Editoriales</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar las editoriales disponibles para los libros.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede(MODULO, 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activas</option>
            <option value="inactivo">Inactivas</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede(MODULO, 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nueva Editorial
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de editoriales.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="editorialesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="editoriales"
        :total-sin-filtrar="editoriales.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: editorial }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ editorial.nombre }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="editorial.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ editorial.estado === 'activo' ? 'ACTIVA' : 'INACTIVA' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede(MODULO, 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(editorial)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede(MODULO, editorial.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="editorial.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === editorial.id_editorial"
                  @click="solicitarCambioEstadoEditorial(editorial)"
                >
                  <i class="bi" :class="editorial.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearEditorial
      ref="refCrearEditorial"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEditorial"
    />

    <EditarEditorial
      ref="refEditarEditorial"
      :editorial="editorialSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarEditorial"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarEditorial"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Editorial"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el colegio ya no trabaja con esta editorial"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó la editorial."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionEditorial"
    >
      <p v-if="editorialParaDesactivar" class="mb-0">
        ¿Deseas desactivar la editorial <strong>{{ editorialParaDesactivar.nombre }}</strong
        >? Los libros que ya la tienen la conservan; solo dejará de aparecer al registrar libros nuevos. Podrás
        reactivarla más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-editoriales {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-editoriales .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-editoriales .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-editoriales .form-control:focus,
.pagina-editoriales .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-editoriales thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
