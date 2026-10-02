<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalConfirmacion from '@/components/modales/ModalConfirmacion.vue';
import CrearPermiso from './CrearPermiso.vue';
import EditarPermiso from './EditarPermiso.vue';
import type { DatosEdicionPermiso, DatosNuevoPermiso, Permiso } from './tipos';
import { abrirModal } from '@/utils/modal';

const permisos = ref<Permiso[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPermisos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/permisos');
    permisos.value = response.data;
  } catch (err: any) {
    // El backend responde 500 con texto plano cuando no hay permisos registrados:
    // se trata como lista vacía en vez de mostrar un error al usuario.
    if (err.response?.status === 500) {
      permisos.value = [];
    } else {
      error.value = 'No se pudieron cargar los permisos';
    }
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('permisos', 'ver')) {
    cargarPermisos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const permisoSeleccionado = ref<Permiso | null>(null);
const refCrearPermiso = ref<InstanceType<typeof CrearPermiso> | null>(null);
const refEditarPermiso = ref<InstanceType<typeof EditarPermiso> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const permisoParaDesactivar = ref<Permiso | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoDesactivacion = ref(false);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const permisosFiltrados = computed(() =>
  permisos.value.filter((p) => {
    const texto = `${p.codigo} ${p.modulo} ${p.accion} ${p.nombre} ${p.descripcion}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || p.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => permisos.value.filter((p) => p.estado === 'activo').length);
const totalInactivos = computed(() => permisos.value.filter((p) => p.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Permisos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Permisos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Permisos', valor: permisos.value.length, icono: 'bi-key', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearPermiso');
}

function abrirEdicion(permiso: Permiso) {
  errorEdicion.value = null;
  permisoSeleccionado.value = permiso;
  abrirModal('modalEditarPermiso');
}

async function onGuardarPermiso(datos: DatosNuevoPermiso) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/permisos', {
      codigo: datos.codigo,
      modulo: datos.modulo,
      accion: datos.accion,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refCrearPermiso.value?.cerrar();
    await cargarPermisos();
    refAvisoExito.value?.mostrar('Permiso creado correctamente');
  } catch (err) {
    errorCreacion.value = 'No se pudo guardar el permiso';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarPermiso(datos: DatosEdicionPermiso) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/permisos/${datos.id_permiso}`, {
      modulo: datos.modulo,
      accion: datos.accion,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refEditarPermiso.value?.cerrar();
    await cargarPermisos();
    refAvisoExito.value?.mostrar('Permiso actualizado correctamente');
  } catch (err) {
    errorEdicion.value = 'No se pudo actualizar el permiso';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoPermiso(permiso: Permiso) {
  idCambiandoEstado.value = permiso.id_permiso;
  error.value = '';

  try {
    const activo = permiso.estado !== 'activo';
    await api.patch(`/permisos/${permiso.id_permiso}/estado`, { activo });
    await cargarPermisos();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del permiso';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un permiso no pide confirmación (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoPermiso(permiso: Permiso) {
  if (permiso.estado === 'activo') {
    permisoParaDesactivar.value = permiso;
    abrirModal('modalConfirmarDesactivarPermiso');
    return;
  }
  alternarEstadoPermiso(permiso);
}

async function confirmarDesactivacionPermiso() {
  if (!permisoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  await alternarEstadoPermiso(permisoParaDesactivar.value);
  confirmandoDesactivacion.value = false;
  refConfirmarDesactivacion.value?.cerrar();
}
</script>

<template>
  <div class="pagina-permisos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Permisos del Sistema</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los permisos disponibles para los roles.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('permisos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por código, módulo o nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('permisos', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Permiso
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('permisos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de permisos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="permisosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="permisos"
        :total-sin-filtrar="permisos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Código</th>
            <th>Módulo</th>
            <th>Acción</th>
            <th>Nombre</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: permiso }">
          <tr>
            <td><code>{{ permiso.codigo }}</code></td>
            <td>{{ permiso.modulo }}</td>
            <td>{{ permiso.accion }}</td>
            <td class="fw-semibold text-dark">{{ permiso.nombre }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="permiso.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ permiso.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('permisos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(permiso)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('permisos', permiso.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="permiso.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === permiso.id_permiso"
                  @click="solicitarCambioEstadoPermiso(permiso)"
                >
                  <i class="bi" :class="permiso.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearPermiso
      ref="refCrearPermiso"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPermiso"
    />

    <EditarPermiso
      ref="refEditarPermiso"
      :permiso="permisoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarPermiso"
    />

    <ModalConfirmacion
      id="modalConfirmarDesactivarPermiso"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Permiso"
      :mensaje="`¿Deseas desactivar el permiso &quot;${permisoParaDesactivar?.nombre ?? ''}&quot;? Podrás reactivarlo más adelante.`"
      texto-confirmar="Desactivar"
      texto-confirmando="Desactivando…"
      variante="peligro"
      :confirmando="confirmandoDesactivacion"
      @confirmar="confirmarDesactivacionPermiso"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-permisos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-permisos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-permisos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-permisos .form-control:focus,
.pagina-permisos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-permisos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
