<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import CrearTipoEmpleado from './CrearTipoEmpleado.vue';
import EditarTipoEmpleado from './EditarTipoEmpleado.vue';
import type { DatosEdicionTipoEmpleado, DatosNuevoTipoEmpleado, TipoEmpleado } from './tipos';
import { abrirModal } from './utilidadesModal';

const tiposEmpleado = ref<TipoEmpleado[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarTiposEmpleado() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/tipos-empleado');
    tiposEmpleado.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los tipos de empleado';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('tipos de empleado', 'ver')) {
    cargarTiposEmpleado();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const tipoSeleccionado = ref<TipoEmpleado | null>(null);
const refCrearTipoEmpleado = ref<InstanceType<typeof CrearTipoEmpleado> | null>(null);
const refEditarTipoEmpleado = ref<InstanceType<typeof EditarTipoEmpleado> | null>(null);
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

const tiposFiltrados = computed(() =>
  tiposEmpleado.value.filter((t) => {
    const coincideTexto = t.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || t.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => tiposEmpleado.value.filter((t) => t.estado === 'activo').length);
const totalInactivos = computed(() => tiposEmpleado.value.filter((t) => t.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Tipos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Tipos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Tipos', valor: tiposEmpleado.value.length, icono: 'bi-person-lines-fill', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirEdicion(tipo: TipoEmpleado) {
  tipoSeleccionado.value = tipo;
  abrirModal('modalEditarTipoEmpleado');
}

async function onGuardarTipoEmpleado(datos: DatosNuevoTipoEmpleado) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/tipos-empleado', {
      nombre: datos.nombre,
    });
    refCrearTipoEmpleado.value?.cerrar();
    await cargarTiposEmpleado();
    mostrarMensajeExito('Tipo de empleado creado correctamente');
  } catch (err) {
    errorCreacion.value = 'No se pudo guardar el tipo de empleado';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarTipoEmpleado(datos: DatosEdicionTipoEmpleado) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/tipos-empleado/${datos.id_tipo}`, {
      nombre: datos.nombre,
    });
    refEditarTipoEmpleado.value?.cerrar();
    await cargarTiposEmpleado();
    mostrarMensajeExito('Tipo de empleado actualizado correctamente');
  } catch (err) {
    errorEdicion.value = 'No se pudo actualizar el tipo de empleado';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoTipoEmpleado(tipo: TipoEmpleado) {
  idCambiandoEstado.value = tipo.id_tipo;
  error.value = '';

  try {
    const activo = tipo.estado !== 'activo';
    await api.patch(`/tipos-empleado/${tipo.id_tipo}/estado`, { activo });
    await cargarTiposEmpleado();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del tipo de empleado';
  } finally {
    idCambiandoEstado.value = null;
  }
}
</script>

<template>
  <div class="pagina-tipos-empleado min-vh-100 bg-light">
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
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Tipos de Empleado</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los tipos de empleado disponibles.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('tipos de empleado', 'ver')" class="d-flex flex-wrap gap-2">
          <div class="input-group" style="max-width: 280px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por nombre…"
            />
          </div>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('tipos de empleado', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirModal('modalCrearTipoEmpleado')"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Tipo de Empleado
        </button>
      </div>

      <div v-if="error" class="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
        <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
        <span>{{ error }}</span>
      </div>

      <div v-if="!permisosService.puede('tipos de empleado', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de tipos de empleado.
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
                <th>Nombre</th>
                <th>Estado</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody v-if="cargando">
              <tr>
                <td colspan="3" class="text-center text-secondary py-4">Cargando tipos de empleado…</td>
              </tr>
            </tbody>
            <tbody v-else-if="tiposFiltrados.length === 0">
              <tr>
                <td colspan="3" class="text-center text-secondary py-4">No se encontraron tipos de empleado.</td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr v-for="tipo in tiposFiltrados" :key="tipo.id_tipo">
                <td class="fw-semibold text-dark">{{ tipo.nombre }}</td>
                <td>
                  <span
                    class="badge rounded-pill"
                    :class="tipo.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                  >
                    {{ tipo.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
                  </span>
                </td>
                <td class="text-center">
                  <div class="btn-group" role="group">
                    <button
                      v-if="permisosService.puede('tipos de empleado', 'editar')"
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      title="Editar"
                      @click="abrirEdicion(tipo)"
                    >
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button
                      v-if="permisosService.puede('tipos de empleado', tipo.estado === 'activo' ? 'desactivar' : 'activar')"
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      :title="tipo.estado === 'activo' ? 'Desactivar' : 'Activar'"
                      :disabled="idCambiandoEstado === tipo.id_tipo"
                      @click="alternarEstadoTipoEmpleado(tipo)"
                    >
                      <i class="bi" :class="tipo.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card-footer d-flex justify-content-between align-items-center">
          <span class="small text-secondary">
            {{ tiposFiltrados.length }} de {{ tiposEmpleado.length }} tipos de empleado · Activos:
            {{ totalActivos }} · Inactivos: {{ totalInactivos }}
          </span>
          <nav aria-label="Paginación de tipos de empleado">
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

    <CrearTipoEmpleado
      ref="refCrearTipoEmpleado"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarTipoEmpleado"
    />

    <EditarTipoEmpleado
      ref="refEditarTipoEmpleado"
      :tipo-empleado="tipoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarTipoEmpleado"
    />
  </div>
</template>

<style scoped>
/* Remapea los tokens de color de Bootstrap a la paleta institucional:
   badges, alertas y botones los heredan automáticamente (también dentro
   de los modales hijos, montados como descendientes de .pagina-tipos-empleado). */
.pagina-tipos-empleado {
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

.pagina-tipos-empleado .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-tipos-empleado .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-tipos-empleado .form-control:focus,
.pagina-tipos-empleado .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-tipos-empleado thead th {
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
