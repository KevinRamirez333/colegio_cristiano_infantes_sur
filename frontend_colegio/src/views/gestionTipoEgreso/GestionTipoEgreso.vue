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
import CrearTipoEgreso from './CrearTipoEgreso.vue';
import EditarTipoEgreso from './EditarTipoEgreso.vue';
import type { DatosEdicionTipoEgreso, DatosNuevoTipoEgreso, TipoEgreso } from './tipos';
import { abrirModal } from '@/utils/modal';

const MODULO = 'Tipos-Egreso';

const tiposEgreso = ref<TipoEgreso[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarTiposEgreso() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/tipos-egreso');
    tiposEgreso.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los tipos de egreso';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'ver')) {
    cargarTiposEgreso();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const tipoSeleccionado = ref<TipoEgreso | null>(null);
const refCrearTipoEgreso = ref<InstanceType<typeof CrearTipoEgreso> | null>(null);
const refEditarTipoEgreso = ref<InstanceType<typeof EditarTipoEgreso> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const tipoParaDesactivar = ref<TipoEgreso | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const tiposFiltrados = computed(() =>
  tiposEgreso.value.filter((t) => {
    const coincideTexto = t.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || t.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => tiposEgreso.value.filter((t) => t.estado === 'activo').length);
const totalInactivos = computed(() => tiposEgreso.value.filter((t) => t.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Tipos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Tipos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Tipos', valor: tiposEgreso.value.length, icono: 'bi-tags', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearTipoEgreso');
}

function abrirEdicion(tipo: TipoEgreso) {
  errorEdicion.value = null;
  tipoSeleccionado.value = tipo;
  abrirModal('modalEditarTipoEgreso');
}

async function onGuardarTipoEgreso(datos: DatosNuevoTipoEgreso) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/tipos-egreso', {
      nombre: datos.nombre,
    });
    refCrearTipoEgreso.value?.cerrar();
    await cargarTiposEgreso();
    refAvisoExito.value?.mostrar('Tipo de egreso creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el tipo de egreso';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarTipoEgreso(datos: DatosEdicionTipoEgreso) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/tipos-egreso/${datos.id_tipo_egreso}`, {
      nombre: datos.nombre,
    });
    refEditarTipoEgreso.value?.cerrar();
    await cargarTiposEgreso();
    refAvisoExito.value?.mostrar('Tipo de egreso actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el tipo de egreso';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarTipoEgreso(tipo: TipoEgreso) {
  idCambiandoEstado.value = tipo.id_tipo_egreso;
  error.value = '';

  try {
    await api.patch(`/tipos-egreso/${tipo.id_tipo_egreso}/estado`, { activo: true });
    await cargarTiposEgreso();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del tipo de egreso';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un tipo de egreso no pide confirmación ni motivo (acción de bajo riesgo);
// desactivarlo sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoTipoEgreso(tipo: TipoEgreso) {
  if (tipo.estado === 'activo') {
    errorDesactivacion.value = null;
    tipoParaDesactivar.value = tipo;
    abrirModal('modalConfirmarDesactivarTipoEgreso');
    return;
  }
  activarTipoEgreso(tipo);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el tipo de egreso y la fecha.
async function confirmarDesactivacionTipoEgreso(datos: { motivo: string }) {
  if (!tipoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/tipos-egreso/${tipoParaDesactivar.value.id_tipo_egreso}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarTiposEgreso();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el tipo de egreso';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-tipos-egreso min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Tipos de Egreso</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los tipos de egreso disponibles.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede(MODULO, 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede(MODULO, 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Tipo de Egreso
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de tipos de egreso.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="tiposFiltrados"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="tipos de egreso"
        :total-sin-filtrar="tiposEgreso.length"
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
            <td class="fw-semibold text-dark text-capitalize">{{ tipo.nombre }}</td>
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
                  v-if="permisosService.puede(MODULO, 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(tipo)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede(MODULO, tipo.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="tipo.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === tipo.id_tipo_egreso"
                  @click="solicitarCambioEstadoTipoEgreso(tipo)"
                >
                  <i class="bi" :class="tipo.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearTipoEgreso
      ref="refCrearTipoEgreso"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarTipoEgreso"
    />

    <EditarTipoEgreso
      ref="refEditarTipoEgreso"
      :tipo-egreso="tipoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarTipoEgreso"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarTipoEgreso"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Tipo de Egreso"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. ya no se usa este tipo de gasto"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el tipo de egreso."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionTipoEgreso"
    >
      <p v-if="tipoParaDesactivar" class="mb-0">
        ¿Deseas desactivar el tipo de egreso <strong>{{ tipoParaDesactivar.nombre }}</strong
        >? Los egresos ya registrados no cambian. Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-tipos-egreso {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-tipos-egreso .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-tipos-egreso .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-tipos-egreso .form-control:focus,
.pagina-tipos-egreso .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-tipos-egreso thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
