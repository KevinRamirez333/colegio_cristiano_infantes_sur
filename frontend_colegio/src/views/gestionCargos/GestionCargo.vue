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
import CrearCargo from './CrearCargo.vue';
import EditarCargo from './EditarCargo.vue';
import CargosCatedratico from './CargosCatedratico.vue';
import type {
  Cargo,
  CargoCatedratico,
  DatosAsignarCargoCatedratico,
  DatosDesactivarCargoCatedratico,
  DatosEdicionCargo,
  DatosNuevoCargo,
} from './tipos';
import { abrirModal } from '@/utils/modal';

const cargos = ref<Cargo[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarCargos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/cargos');
    cargos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los cargos';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  // También se usa como catálogo para vincular en el modal de Cargos de
  // Catedrático, que puede estar habilitado sin el permiso "ver" del listado.
  if (permisosService.puede('cargos', 'ver') || permisosService.puede('cargos', 'gestionar-catedraticos')) {
    cargarCargos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const cargoSeleccionado = ref<Cargo | null>(null);
const refCrearCargo = ref<InstanceType<typeof CrearCargo> | null>(null);
const refEditarCargo = ref<InstanceType<typeof EditarCargo> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const cargoParaDesactivar = ref<Cargo | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const cargosFiltrados = computed(() =>
  cargos.value.filter((c) => {
    const coincideTexto = c.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || c.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => cargos.value.filter((c) => c.estado === 'activo').length);
const totalInactivos = computed(() => cargos.value.filter((c) => c.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Cargos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Cargos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Cargos', valor: cargos.value.length, icono: 'bi-briefcase', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearCargo');
}

function abrirEdicion(cargo: Cargo) {
  errorEdicion.value = null;
  cargoSeleccionado.value = cargo;
  abrirModal('modalEditarCargo');
}

async function onGuardarCargo(datos: DatosNuevoCargo) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/cargos', {
      nombre: datos.nombre,
    });
    refCrearCargo.value?.cerrar();
    await cargarCargos();
    refAvisoExito.value?.mostrar('Cargo creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el cargo';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarCargo(datos: DatosEdicionCargo) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/cargos/${datos.id_cargo}`, {
      nombre: datos.nombre,
    });
    refEditarCargo.value?.cerrar();
    await cargarCargos();
    refAvisoExito.value?.mostrar('Cargo actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el cargo';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarCargo(cargo: Cargo) {
  idCambiandoEstado.value = cargo.id_cargo;
  error.value = '';

  try {
    await api.patch(`/cargos/${cargo.id_cargo}/estado`, { activo: true });
    await cargarCargos();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del cargo';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un cargo no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoCargo(cargo: Cargo) {
  if (cargo.estado === 'activo') {
    errorDesactivacion.value = null;
    cargoParaDesactivar.value = cargo;
    abrirModal('modalConfirmarDesactivarCargo');
    return;
  }
  activarCargo(cargo);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el cargo y la fecha.
async function confirmarDesactivacionCargo(datos: { motivo: string }) {
  if (!cargoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/cargos/${cargoParaDesactivar.value.id_cargo}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarCargos();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el cargo';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

// Qué cargos cuentan como catedrático (ver cargo_catedratico): global, no por fila, así
// que el botón vive en la cabecera igual que "Nuevo Cargo", no dentro de la tabla.
const refCargosCatedratico = ref<InstanceType<typeof CargosCatedratico> | null>(null);
const cargosCatedratico = ref<CargoCatedratico[]>([]);
const cargandoCargosCatedratico = ref(false);
const guardandoCargoCatedratico = ref(false);
const idDesactivandoCargoCatedratico = ref<number | null>(null);
const errorCargosCatedratico = ref<string | null>(null);

function abrirCargosCatedratico() {
  errorCargosCatedratico.value = null;
  abrirModal('modalCargosCatedratico');
  cargarCargosCatedratico();
}

async function cargarCargosCatedratico() {
  cargandoCargosCatedratico.value = true;
  errorCargosCatedratico.value = null;

  try {
    const response = await api.get('/cargos/catedraticos');
    cargosCatedratico.value = response.data;
  } catch (err) {
    errorCargosCatedratico.value = 'No se pudieron cargar los cargos de catedrático';
  } finally {
    cargandoCargosCatedratico.value = false;
  }
}

async function onAsignarCargoCatedratico(datos: DatosAsignarCargoCatedratico) {
  errorCargosCatedratico.value = null;
  guardandoCargoCatedratico.value = true;

  try {
    await api.put(`/cargos/catedraticos/${datos.id_cargo}`);
    await cargarCargosCatedratico();
  } catch (err: any) {
    errorCargosCatedratico.value = err.response?.data?.message ?? 'No se pudo vincular el cargo';
  } finally {
    guardandoCargoCatedratico.value = false;
  }
}

async function onDesactivarCargoCatedratico(datos: DatosDesactivarCargoCatedratico) {
  idDesactivandoCargoCatedratico.value = datos.id_cargo;
  errorCargosCatedratico.value = null;

  try {
    await api.patch(`/cargos/catedraticos/${datos.id_cargo}/estado`);
    await cargarCargosCatedratico();
  } catch (err: any) {
    errorCargosCatedratico.value = err.response?.data?.message ?? 'No se pudo desvincular el cargo';
  } finally {
    idDesactivandoCargoCatedratico.value = null;
  }
}
</script>

<template>
  <div class="pagina-cargos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Cargos</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los cargos disponibles para los empleados.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('cargos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('cargos', 'gestionar-catedraticos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirCargosCatedratico"
          >
            <i class="bi bi-mortarboard me-1"></i>Cargos de Catedrático
          </button>
          <button
            v-if="permisosService.puede('cargos', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Cargo
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('cargos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de cargos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="cargosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="cargos"
        :total-sin-filtrar="cargos.length"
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
        <template #fila="{ item: cargo }">
          <tr>
            <td class="fw-semibold text-dark">{{ cargo.nombre }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="cargo.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ cargo.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('cargos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(cargo)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('cargos', cargo.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="cargo.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === cargo.id_cargo"
                  @click="solicitarCambioEstadoCargo(cargo)"
                >
                  <i class="bi" :class="cargo.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearCargo
      ref="refCrearCargo"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarCargo"
    />

    <EditarCargo
      ref="refEditarCargo"
      :cargo="cargoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarCargo"
    />

    <CargosCatedratico
      ref="refCargosCatedratico"
      :catalogo="cargos"
      :vinculados="cargosCatedratico"
      :cargando="cargandoCargosCatedratico"
      :guardando="guardandoCargoCatedratico"
      :id-desactivando="idDesactivandoCargoCatedratico"
      :error="errorCargosCatedratico"
      @asignar="onAsignarCargoCatedratico"
      @desactivar="onDesactivarCargoCatedratico"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarCargo"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Cargo"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el colegio ya no tiene este puesto"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el cargo."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionCargo"
    >
      <p v-if="cargoParaDesactivar" class="mb-0">
        ¿Deseas desactivar el cargo <strong>{{ cargoParaDesactivar.nombre }}</strong
        >? Los empleados que ya lo tienen no cambian. Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-cargos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-cargos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-cargos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-cargos .form-control:focus,
.pagina-cargos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-cargos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
