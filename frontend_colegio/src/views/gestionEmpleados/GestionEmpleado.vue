<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import CrearEmpleado from './CrearEmpleado.vue';
import EditarEmpleado from './EditarEmpleado.vue';
import type {
  CargoDisponible,
  DatosEdicionEmpleado,
  DatosNuevoEmpleado,
  Empleado,
  TipoEmpleadoDisponible,
} from './tipos';
import { abrirModal } from './utilidadesModal';

const empleados = ref<Empleado[]>([]);
const cargando = ref(false);
const error = ref('');
const tiposDisponibles = ref<TipoEmpleadoDisponible[]>([]);
const cargosDisponibles = ref<CargoDisponible[]>([]);

async function cargarEmpleados() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/empleados');
    empleados.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los empleados';
  } finally {
    cargando.value = false;
  }
}

async function cargarTiposDisponibles() {
  try {
    const response = await api.get('/tipos-empleado');
    tiposDisponibles.value = (response.data as TipoEmpleadoDisponible[]).filter((t) => t.estado === 'activo');
  } catch (err) {
    // El selector de tipo simplemente queda vacío; no bloquea el resto de la pantalla.
  }
}

async function cargarCargosDisponibles() {
  try {
    const response = await api.get('/cargos');
    cargosDisponibles.value = (response.data as CargoDisponible[]).filter((c) => c.estado === 'activo');
  } catch (err) {
    // El selector de cargo simplemente queda vacío; no bloquea el resto de la pantalla.
  }
}

onMounted(() => {
  if (permisosService.puede('empleados', 'ver')) {
    cargarEmpleados();
  }
  cargarTiposDisponibles();
  cargarCargosDisponibles();
});

const busqueda = ref('');
const filtroEstado = ref('');
const empleadoSeleccionado = ref<Empleado | null>(null);
const refCrearEmpleado = ref<InstanceType<typeof CrearEmpleado> | null>(null);
const refEditarEmpleado = ref<InstanceType<typeof EditarEmpleado> | null>(null);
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

const empleadosFiltrados = computed(() =>
  empleados.value.filter((e) => {
    const texto = `${e.nombre} ${e.apellido} ${e.dpi ?? ''} ${e.tipo} ${e.cargo}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => empleados.value.filter((e) => e.estado === 'activo').length);
const totalInactivos = computed(() => empleados.value.filter((e) => e.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Empleados Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Empleados Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Empleados', valor: empleados.value.length, icono: 'bi-person-badge', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirEdicion(empleado: Empleado) {
  empleadoSeleccionado.value = empleado;
  abrirModal('modalEditarEmpleado');
}

async function onGuardarEmpleado(datos: DatosNuevoEmpleado) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/empleados', {
      id_tipo: datos.id_tipo,
      id_cargo: datos.id_cargo,
      nombre: datos.nombre,
      apellido: datos.apellido,
      dpi: datos.dpi || null,
      nit: datos.nit || null,
      fecha_ingreso: datos.fecha_ingreso || null,
      salario_base: datos.salario_base,
    });
    refCrearEmpleado.value?.cerrar();
    await cargarEmpleados();
    mostrarMensajeExito('Empleado creado correctamente');
  } catch (err) {
    errorCreacion.value = 'No se pudo guardar el empleado';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarEmpleado(datos: DatosEdicionEmpleado) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/empleados/${datos.id_empleado}`, {
      id_tipo: datos.id_tipo,
      id_cargo: datos.id_cargo,
      nombre: datos.nombre,
      apellido: datos.apellido,
      dpi: datos.dpi || null,
      nit: datos.nit || null,
      fecha_ingreso: datos.fecha_ingreso || null,
      salario_base: datos.salario_base,
    });
    refEditarEmpleado.value?.cerrar();
    await cargarEmpleados();
    mostrarMensajeExito('Empleado actualizado correctamente');
  } catch (err) {
    errorEdicion.value = 'No se pudo actualizar el empleado';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoEmpleado(empleado: Empleado) {
  idCambiandoEstado.value = empleado.id_empleado;
  error.value = '';

  try {
    const activo = empleado.estado !== 'activo';
    await api.patch(`/empleados/${empleado.id_empleado}/estado`, { activo });
    await cargarEmpleados();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del empleado';
  } finally {
    idCambiandoEstado.value = null;
  }
}
</script>

<template>
  <div class="pagina-empleados min-vh-100 bg-light">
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
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Empleados</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los empleados del colegio.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('empleados', 'ver')" class="d-flex flex-wrap gap-2">
          <div class="input-group" style="max-width: 280px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por nombre, DPI, tipo o cargo…"
            />
          </div>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('empleados', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirModal('modalCrearEmpleado')"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Empleado
        </button>
      </div>

      <div v-if="error" class="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
        <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
        <span>{{ error }}</span>
      </div>

      <div v-if="!permisosService.puede('empleados', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de empleados.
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
                <th>Nombre completo</th>
                <th>DPI</th>
                <th>Tipo</th>
                <th>Cargo</th>
                <th>Salario Base</th>
                <th>Estado</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody v-if="cargando">
              <tr>
                <td colspan="7" class="text-center text-secondary py-4">Cargando empleados…</td>
              </tr>
            </tbody>
            <tbody v-else-if="empleadosFiltrados.length === 0">
              <tr>
                <td colspan="7" class="text-center text-secondary py-4">No se encontraron empleados.</td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr v-for="empleado in empleadosFiltrados" :key="empleado.id_empleado">
                <td class="fw-semibold text-dark">{{ empleado.nombre }} {{ empleado.apellido }}</td>
                <td>{{ empleado.dpi || '—' }}</td>
                <td>
                  <span class="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle">
                    {{ empleado.tipo }}
                  </span>
                </td>
                <td>{{ empleado.cargo }}</td>
                <td>Q{{ Number(empleado.salario_base).toFixed(2) }}</td>
                <td>
                  <span
                    class="badge rounded-pill"
                    :class="empleado.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                  >
                    {{ empleado.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
                  </span>
                </td>
                <td class="text-center">
                  <div class="btn-group" role="group">
                    <button
                      v-if="permisosService.puede('empleados', 'editar')"
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      title="Editar"
                      @click="abrirEdicion(empleado)"
                    >
                      <i class="bi bi-pencil"></i>
                    </button>
                    <button
                      v-if="permisosService.puede('empleados', empleado.estado === 'activo' ? 'desactivar' : 'activar')"
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      :title="empleado.estado === 'activo' ? 'Desactivar' : 'Activar'"
                      :disabled="idCambiandoEstado === empleado.id_empleado"
                      @click="alternarEstadoEmpleado(empleado)"
                    >
                      <i class="bi" :class="empleado.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card-footer d-flex justify-content-between align-items-center">
          <span class="small text-secondary">
            {{ empleadosFiltrados.length }} de {{ empleados.length }} empleados · Activos:
            {{ totalActivos }} · Inactivos: {{ totalInactivos }}
          </span>
          <nav aria-label="Paginación de empleados">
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

    <CrearEmpleado
      ref="refCrearEmpleado"
      :tipos="tiposDisponibles"
      :cargos="cargosDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEmpleado"
    />

    <EditarEmpleado
      ref="refEditarEmpleado"
      :empleado="empleadoSeleccionado"
      :tipos="tiposDisponibles"
      :cargos="cargosDisponibles"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarEmpleado"
    />
  </div>
</template>

<style scoped>
/* Remapea los tokens de color de Bootstrap a la paleta institucional:
   badges, alertas y botones los heredan automáticamente (también dentro
   de los modales hijos, montados como descendientes de .pagina-empleados). */
.pagina-empleados {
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

.pagina-empleados .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-empleados .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-empleados .form-control:focus,
.pagina-empleados .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-empleados thead th {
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
