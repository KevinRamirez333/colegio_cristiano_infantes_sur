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
import CrearTipoEmpleado from './CrearTipoEmpleado.vue';
import EditarTipoEmpleado from './EditarTipoEmpleado.vue';
import CargosDeTipoEmpleado from './CargosDeTipoEmpleado.vue';
import type {
  CargoDisponible,
  CargoTipoEmpleado,
  DatosAsignarCargo,
  DatosDesactivarCargo,
  DatosEdicionTipoEmpleado,
  DatosNuevoTipoEmpleado,
  TipoEmpleado,
} from './tipos';
import { abrirModal } from '@/utils/modal';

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
  if (permisosService.puede('tipos-de-empleado', 'ver')) {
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
const tipoParaDesactivar = ref<TipoEmpleado | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);
const tipoParaCargos = ref<TipoEmpleado | null>(null);
const refCargosDeTipoEmpleado = ref<InstanceType<typeof CargosDeTipoEmpleado> | null>(null);
const catalogoCargos = ref<CargoDisponible[]>([]);
const cargosVinculadosTipo = ref<CargoTipoEmpleado[]>([]);
const cargandoCargosVinculados = ref(false);
const guardandoCargoVinculado = ref(false);
const idDesactivandoCargo = ref<number | null>(null);
const errorCargosVinculados = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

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

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearTipoEmpleado');
}

function abrirEdicion(tipo: TipoEmpleado) {
  errorEdicion.value = null;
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
    refAvisoExito.value?.mostrar('Tipo de empleado creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el tipo de empleado';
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
    refAvisoExito.value?.mostrar('Tipo de empleado actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el tipo de empleado';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarTipoEmpleado(tipo: TipoEmpleado) {
  idCambiandoEstado.value = tipo.id_tipo;
  error.value = '';

  try {
    await api.patch(`/tipos-empleado/${tipo.id_tipo}/estado`, { activo: true });
    await cargarTiposEmpleado();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del tipo de empleado';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un tipo de empleado no pide confirmación ni motivo (acción de bajo riesgo);
// desactivarlo sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoTipoEmpleado(tipo: TipoEmpleado) {
  if (tipo.estado === 'activo') {
    errorDesactivacion.value = null;
    tipoParaDesactivar.value = tipo;
    abrirModal('modalConfirmarDesactivarTipoEmpleado');
    return;
  }
  activarTipoEmpleado(tipo);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el tipo de empleado y la fecha.
async function confirmarDesactivacionTipoEmpleado(datos: { motivo: string }) {
  if (!tipoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/tipos-empleado/${tipoParaDesactivar.value.id_tipo}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarTiposEmpleado();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el tipo de empleado';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

function abrirCargosDeTipo(tipo: TipoEmpleado) {
  errorCargosVinculados.value = null;
  tipoParaCargos.value = tipo;
  abrirModal('modalCargosDeTipoEmpleado');
  cargarCargosVinculados(tipo.id_tipo);
}

async function cargarCargosVinculados(idTipo: number) {
  cargandoCargosVinculados.value = true;
  errorCargosVinculados.value = null;

  try {
    const [resCatalogo, resVinculados] = await Promise.all([
      api.get('/cargos'),
      api.get(`/tipos-empleado/${idTipo}/cargos`),
    ]);
    catalogoCargos.value = resCatalogo.data;
    cargosVinculadosTipo.value = resVinculados.data;
  } catch (err) {
    errorCargosVinculados.value = 'No se pudieron cargar los cargos vinculados';
  } finally {
    cargandoCargosVinculados.value = false;
  }
}

async function onAsignarCargo(datos: DatosAsignarCargo) {
  errorCargosVinculados.value = null;
  guardandoCargoVinculado.value = true;

  try {
    await api.put(`/tipos-empleado/${datos.id_tipo}/cargos/${datos.id_cargo}`);
    await cargarCargosVinculados(datos.id_tipo);
  } catch (err: any) {
    // El backend manda un motivo específico aquí (ej. "el cargo ya está vinculado
    // a otro tipo"), no solo un error genérico de servidor; se muestra tal cual.
    errorCargosVinculados.value = err.response?.data?.message ?? 'No se pudo vincular el cargo';
  } finally {
    guardandoCargoVinculado.value = false;
  }
}

async function onDesactivarCargo(datos: DatosDesactivarCargo) {
  idDesactivandoCargo.value = datos.id_cargo;
  errorCargosVinculados.value = null;

  try {
    await api.patch(`/tipos-empleado/${datos.id_tipo}/cargos/${datos.id_cargo}/estado`);
    await cargarCargosVinculados(datos.id_tipo);
  } catch (err: any) {
    errorCargosVinculados.value = err.response?.data?.message ?? 'No se pudo desvincular el cargo';
  } finally {
    idDesactivandoCargo.value = null;
  }
}
</script>

<template>
  <div class="pagina-tipos-empleado min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Tipos de Empleado</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los tipos de empleado disponibles.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('tipos-de-empleado', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('tipos-de-empleado', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Tipo de Empleado
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('tipos-de-empleado', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de tipos de empleado.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="tiposFiltrados"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="tipos de empleado"
        :total-sin-filtrar="tiposEmpleado.length"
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
        <template #fila="{ item: tipo }">
          <tr>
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
                  v-if="permisosService.puede('tipos-de-empleado', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(tipo)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('tipos-de-empleado', tipo.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="tipo.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === tipo.id_tipo"
                  @click="solicitarCambioEstadoTipoEmpleado(tipo)"
                >
                  <i class="bi" :class="tipo.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('tipos-de-empleado', 'gestionar-cargos')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Cargos vinculados"
                  @click="abrirCargosDeTipo(tipo)"
                >
                  <i class="bi bi-briefcase"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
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

    <CargosDeTipoEmpleado
      ref="refCargosDeTipoEmpleado"
      :tipo-empleado="tipoParaCargos"
      :catalogo="catalogoCargos"
      :vinculados="cargosVinculadosTipo"
      :cargando="cargandoCargosVinculados"
      :guardando="guardandoCargoVinculado"
      :id-desactivando="idDesactivandoCargo"
      :error="errorCargosVinculados"
      @asignar="onAsignarCargo"
      @desactivar="onDesactivarCargo"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarTipoEmpleado"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Tipo de Empleado"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. ya no se contrata personal de este tipo"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el tipo de empleado."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionTipoEmpleado"
    >
      <p v-if="tipoParaDesactivar" class="mb-0">
        ¿Deseas desactivar el tipo de empleado <strong>{{ tipoParaDesactivar.nombre }}</strong
        >? Los empleados que ya lo tienen no cambian. Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-tipos-empleado {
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
</style>
