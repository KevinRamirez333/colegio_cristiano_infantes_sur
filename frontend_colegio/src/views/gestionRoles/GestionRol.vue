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
import CrearRol from './CrearRol.vue';
import EditarRol from './EditarRol.vue';
import PermisosRol from './PermisosRol.vue';
import type { DatosEdicionRol, DatosNuevoRol, DatosPermisosRol, Permiso, Rol } from './tipos';
import { abrirModal } from '@/utils/modal';

const roles = ref<Rol[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarRoles() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/roles');
    roles.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los roles';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('roles', 'ver')) {
    cargarRoles();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const rolSeleccionado = ref<Rol | null>(null);
const refCrearRol = ref<InstanceType<typeof CrearRol> | null>(null);
const refEditarRol = ref<InstanceType<typeof EditarRol> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const rolParaDesactivar = ref<Rol | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);
const rolParaPermisos = ref<Rol | null>(null);
const refPermisosRol = ref<InstanceType<typeof PermisosRol> | null>(null);
const catalogoPermisos = ref<Permiso[]>([]);
const permisosAsignadosRol = ref<Permiso[]>([]);
const cargandoPermisosRol = ref(false);
const guardandoPermisosRol = ref(false);
const errorPermisosRol = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const rolesFiltrados = computed(() =>
  roles.value.filter((r) => {
    const texto = `${r.nombre} ${r.descripcion}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || r.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => roles.value.filter((r) => r.estado === 'activo').length);
const totalInactivos = computed(() => roles.value.filter((r) => r.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Roles Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Roles Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Roles', valor: roles.value.length, icono: 'bi-shield-check', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearRol');
}

function abrirEdicion(rol: Rol) {
  errorEdicion.value = null;
  rolSeleccionado.value = rol;
  abrirModal('modalEditarRol');
}

async function onGuardarRol(datos: DatosNuevoRol) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/roles', {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refCrearRol.value?.cerrar();
    await cargarRoles();
    refAvisoExito.value?.mostrar('Rol creado correctamente');
  } catch (err) {
    errorCreacion.value = (err as any).response?.data?.message ?? 'No se pudo guardar el rol';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarRol(datos: DatosEdicionRol) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/roles/${datos.id_rol}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refEditarRol.value?.cerrar();
    await cargarRoles();
    refAvisoExito.value?.mostrar('Rol actualizado correctamente');
  } catch (err) {
    errorEdicion.value = (err as any).response?.data?.message ?? 'No se pudo actualizar el rol';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarRol(rol: Rol) {
  idCambiandoEstado.value = rol.id_rol;
  error.value = '';

  try {
    await api.patch(`/roles/${rol.id_rol}/estado`, { activo: true });
    await cargarRoles();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del rol';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un rol no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoRol(rol: Rol) {
  if (rol.estado === 'activo') {
    errorDesactivacion.value = null;
    rolParaDesactivar.value = rol;
    abrirModal('modalConfirmarDesactivarRol');
    return;
  }
  activarRol(rol);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el rol y la fecha.
async function confirmarDesactivacionRol(datos: { motivo: string }) {
  if (!rolParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/roles/${rolParaDesactivar.value.id_rol}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarRoles();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el rol';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

function abrirPermisosRol(rol: Rol) {
  errorPermisosRol.value = null;
  rolParaPermisos.value = rol;
  abrirModal('modalPermisosRol');
  cargarPermisosRol(rol.id_rol);
}

async function cargarPermisosRol(idRol: number) {
  cargandoPermisosRol.value = true;
  errorPermisosRol.value = null;

  try {
    const [resCatalogo, resAsignados] = await Promise.all([
      api.get('/permisos/selector'),
      api.get(`/roles/${idRol}/permisos`),
    ]);
    catalogoPermisos.value = resCatalogo.data;
    permisosAsignadosRol.value = resAsignados.data;
  } catch (err) {
    errorPermisosRol.value = 'No se pudieron cargar los permisos del rol';
  } finally {
    cargandoPermisosRol.value = false;
  }
}

async function onGuardarPermisosRol(datos: DatosPermisosRol) {
  errorPermisosRol.value = null;
  guardandoPermisosRol.value = true;

  try {
    await api.put(`/roles/${datos.id_rol}/permisos`, { idsPermiso: datos.idsPermiso, motivo: datos.motivo });
    refPermisosRol.value?.cerrar();
    refAvisoExito.value?.mostrar('Permisos del rol actualizados correctamente');
  } catch (err) {
    errorPermisosRol.value =
      (err as any).response?.data?.message ?? 'No se pudieron actualizar los permisos del rol';
  } finally {
    guardandoPermisosRol.value = false;
  }
}
</script>

<template>
  <div class="pagina-roles min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Roles del Sistema</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los roles disponibles para los usuarios.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('roles', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre o descripción…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('roles', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Rol
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('roles', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de roles.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="rolesFiltrados"
        :cargando="cargando"
        :cantidad-columnas="4"
        nombre-entidad-plural="roles"
        :total-sin-filtrar="roles.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Descripción</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: rol }">
          <tr>
            <td class="fw-semibold text-dark">{{ rol.nombre }}</td>
            <td>{{ rol.descripcion }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="rol.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ rol.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('roles', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(rol)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('roles', rol.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="rol.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === rol.id_rol"
                  @click="solicitarCambioEstadoRol(rol)"
                >
                  <i class="bi" :class="rol.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('roles', 'gestionar-permisos')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Permisos del rol"
                  @click="abrirPermisosRol(rol)"
                >
                  <i class="bi bi-key"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearRol
      ref="refCrearRol"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarRol"
    />

    <EditarRol
      ref="refEditarRol"
      :rol="rolSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarRol"
    />

    <PermisosRol
      ref="refPermisosRol"
      :rol="rolParaPermisos"
      :catalogo="catalogoPermisos"
      :asignados="permisosAsignadosRol"
      :cargando="cargandoPermisosRol"
      :guardando="guardandoPermisosRol"
      :error="errorPermisosRol"
      @guardar="onGuardarPermisosRol"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarRol"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Rol"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el rol ya no se utiliza en el colegio"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el rol."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionRol"
    >
      <p v-if="rolParaDesactivar" class="mb-0">
        ¿Deseas desactivar el rol <strong>{{ rolParaDesactivar.nombre }}</strong
        >? Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-roles {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-roles .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-roles .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-roles .form-control:focus,
.pagina-roles .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-roles thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
