<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import CrearPermiso from './CrearPermiso.vue';
import EditarPermiso from './EditarPermiso.vue';
import type { DatosEdicionPermiso, DatosNuevoPermiso, Permiso } from './tipos';
import { abrirModal } from './utilidadesModal';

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

const mensajeExito = ref('');
let temporizadorExito: ReturnType<typeof setTimeout> | null = null;

function mostrarMensajeExito(mensaje: string) {
  mensajeExito.value = mensaje;
  if (temporizadorExito) clearTimeout(temporizadorExito);
  temporizadorExito = setTimeout(() => {
    mensajeExito.value = '';
  }, 3000);
}

onUnmounted(() => {
  if (temporizadorExito) clearTimeout(temporizadorExito);
});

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

function abrirEdicion(permiso: Permiso) {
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
    mostrarMensajeExito('Permiso creado correctamente');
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
    mostrarMensajeExito('Permiso actualizado correctamente');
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
    const accion = permiso.estado === 'activo' ? 'desactivar' : 'activar';
    await api.patch(`/permisos/${accion}/${permiso.id_permiso}`);
    await cargarPermisos();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del permiso';
  } finally {
    idCambiandoEstado.value = null;
  }
}
</script>

<template>
  <div class="pagina-permisos min-vh-100 bg-light">
    <transition name="aviso-exito">
      <div
        v-if="mensajeExito"
        class="aviso-exito position-fixed top-0 end-0 m-3 bg-success text-white shadow rounded-3 d-flex align-items-center gap-2 py-2 px-3 fw-semibold small"
        role="status"
        aria-live="polite"
      >
        <i class="bi bi-check-circle-fill"></i>{{ mensajeExito }}
      </div>
    </transition>

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Permisos del Sistema</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los permisos disponibles para los roles.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('permisos', 'ver')" class="d-flex flex-wrap gap-2">
          <div class="input-group" style="max-width: 280px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por código, módulo o nombre…"
            />
          </div>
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
          @click="abrirModal('modalCrearPermiso')"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Permiso
        </button>
      </div>

      <div v-if="error" class="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
        <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
        <span>{{ error }}</span>
      </div>

      <div v-if="!permisosService.puede('permisos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de permisos.
      </div>

      <template v-else>
      <div class="row row-cols-2 row-cols-md-3 g-3 mb-4">
        <div class="col" v-for="tarjeta in tarjetasEstadisticas" :key="tarjeta.etiqueta">
          <div class="card shadow-sm h-100">
            <div class="card-body d-flex align-items-center gap-3">
              <div
                class="icono-estadistica d-flex align-items-center justify-content-center flex-shrink-0 rounded-3"
                :class="tarjeta.clase"
              >
                <i class="bi" :class="tarjeta.icono"></i>
              </div>
              <div>
                <div class="numero-estadistica">{{ tarjeta.valor }}</div>
                <div class="small text-secondary">{{ tarjeta.etiqueta }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card shadow-sm overflow-hidden">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Código</th>
                <th>Módulo</th>
                <th>Acción</th>
                <th>Nombre</th>
                <th>Estado</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody v-if="cargando">
              <tr>
                <td colspan="6" class="text-center text-secondary py-4">Cargando permisos…</td>
              </tr>
            </tbody>
            <tbody v-else-if="permisosFiltrados.length === 0">
              <tr>
                <td colspan="6" class="text-center text-secondary py-4">No se encontraron permisos.</td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr v-for="permiso in permisosFiltrados" :key="permiso.id_permiso">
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
                      @click="alternarEstadoPermiso(permiso)"
                    >
                      <i class="bi" :class="permiso.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card-footer d-flex justify-content-between align-items-center">
          <span class="small text-secondary">
            {{ permisosFiltrados.length }} de {{ permisos.length }} permisos · Activos:
            {{ totalActivos }} · Inactivos: {{ totalInactivos }}
          </span>
          <nav aria-label="Paginación de permisos">
            <ul class="pagination pagination-sm mb-0">
              <li class="page-item"><a class="page-link" href="#">‹</a></li>
              <li class="page-item active"><a class="page-link" href="#">1</a></li>
              <li class="page-item"><a class="page-link" href="#">›</a></li>
            </ul>
          </nav>
        </div>
      </div>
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
  </div>
</template>

<style scoped>
/* Remapea los tokens de color de Bootstrap a la paleta institucional:
   badges, alertas y botones los heredan automáticamente (también dentro
   de los modales hijos, montados como descendientes de .pagina-permisos). */
.pagina-permisos {
  --bs-primary: #254e94;
  --bs-primary-rgb: 37, 78, 148;
  --bs-primary-text-emphasis: #254e94;
  --bs-primary-bg-subtle: #eff6ff;
  --bs-primary-border-subtle: rgba(37, 78, 148, 0.15);

  --bs-dark: #1b3a6b;
  --bs-dark-rgb: 27, 58, 107;

  --bs-warning: #c8991a;
  --bs-warning-rgb: 200, 153, 26;
  --bs-warning-text-emphasis: #78350f;
  --bs-warning-bg-subtle: #fffbeb;
  --bs-warning-border-subtle: rgba(200, 153, 26, 0.3);

  --bs-success: #16a34a;
  --bs-success-rgb: 22, 163, 74;
  --bs-success-text-emphasis: #15803d;
  --bs-success-bg-subtle: #dcfce7;

  --bs-danger: #dc2626;
  --bs-danger-rgb: 220, 38, 38;
  --bs-danger-text-emphasis: #991b1b;
  --bs-danger-bg-subtle: #fee2e2;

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

.icono-estadistica {
  width: 40px;
  height: 40px;
  font-size: 1.05rem;
}

.numero-estadistica {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--bs-dark);
  line-height: 1;
}

.aviso-exito {
  z-index: 1090;
}

.aviso-exito-enter-active,
.aviso-exito-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.aviso-exito-enter-from,
.aviso-exito-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
