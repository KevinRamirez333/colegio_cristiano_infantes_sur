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
import CrearExistenciaUniforme from './CrearExistenciaUniforme.vue';
import ModalMovimientoExistencia from '@/components/modales/ModalMovimientoExistencia.vue';
import type { DatosMovimientoExistencia } from '@/components/modales/tiposModales';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import type {
  DatosNuevaExistencia,
  ExistenciaUniforme,
  TallaOpcion,
  UniformeOpcion,
} from './tipos';
import { abrirModal } from '@/utils/modal';

const MODULO = 'Existencias-Uniformes';

const existencias = ref<ExistenciaUniforme[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarExistencias() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/existencias-uniformes');
    existencias.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las existencias de uniformes';
  } finally {
    cargando.value = false;
  }
}

// Catálogos para los selects del modal de creación.
const uniformes = ref<UniformeOpcion[]>([]);
const tallas = ref<TallaOpcion[]>([]);

async function cargarOpciones() {
  try {
    const [respuestaUniformes, respuestaTallas] = await Promise.all([api.get('/uniformes'), api.get('/tallas')]);
    uniformes.value = respuestaUniformes.data;
    tallas.value = respuestaTallas.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los uniformes y las tallas disponibles';
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'ver')) {
    cargarExistencias();
  }
  if (permisosService.puede(MODULO, 'crear')) {
    cargarOpciones();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const existenciaSeleccionada = ref<ExistenciaUniforme | null>(null);
const refCrearExistencia = ref<InstanceType<typeof CrearExistenciaUniforme> | null>(null);
const refEditarExistencia = ref<InstanceType<typeof ModalMovimientoExistencia> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const existenciaParaDesactivar = ref<ExistenciaUniforme | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const existenciasFiltradas = computed(() =>
  existencias.value.filter((e) => {
    const texto = busqueda.value.toLowerCase();
    const coincideTexto = e.uniforme.toLowerCase().includes(texto) || e.talla.toLowerCase().includes(texto);
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => existencias.value.filter((e) => e.estado === 'activo').length);
const totalInactivos = computed(() => existencias.value.filter((e) => e.estado === 'inactivo').length);
const totalUnidades = computed(() =>
  existencias.value.filter((e) => e.estado === 'activo').reduce((suma, e) => suma + e.existencias, 0),
);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Registros Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Registros Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Unidades en Existencia', valor: totalUnidades.value, icono: 'bi-boxes', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearExistenciaUniforme');
}

function abrirEdicion(existencia: ExistenciaUniforme) {
  errorEdicion.value = null;
  existenciaSeleccionada.value = existencia;
  abrirModal('modalMovimientoExistenciaUniforme');
}

async function onGuardarExistencia(datos: DatosNuevaExistencia) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/existencias-uniformes', {
      id_uniforme: datos.id_uniforme,
      id_talla: datos.id_talla,
      existencias: datos.existencias,
    });
    refCrearExistencia.value?.cerrar();
    await cargarExistencias();
    refAvisoExito.value?.mostrar('Existencias registradas correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudieron guardar las existencias';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onRegistrarMovimiento(datos: DatosMovimientoExistencia) {
  if (!existenciaSeleccionada.value) {
    return;
  }
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/existencias-uniformes/${existenciaSeleccionada.value.id_uniforme_talla}/movimiento`, {
      tipo_movimiento: datos.tipo_movimiento,
      cantidad: datos.cantidad,
      motivo_bitacora: datos.motivo,
    });
    refEditarExistencia.value?.cerrar();
    await cargarExistencias();
    refAvisoExito.value?.mostrar('Movimiento de existencias registrado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo registrar el movimiento de existencias';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarExistencia(existencia: ExistenciaUniforme) {
  idCambiandoEstado.value = existencia.id_uniforme_talla;
  error.value = '';

  try {
    await api.patch(`/existencias-uniformes/${existencia.id_uniforme_talla}/estado`, { activo: true });
    await cargarExistencias();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de las existencias';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar no pide confirmación ni motivo (acción de bajo riesgo); desactivar sí, mismo criterio
// que gestionUsuarios.vue.
function solicitarCambioEstadoExistencia(existencia: ExistenciaUniforme) {
  if (existencia.estado === 'activo') {
    errorDesactivacion.value = null;
    existenciaParaDesactivar.value = existencia;
    abrirModal('modalConfirmarDesactivarExistenciaUniforme');
    return;
  }
  activarExistencia(existencia);
}

// El backend exige el motivo y lo guarda en la bitácora. También bloquea desactivar una talla de un
// uniforme que ya tuvo ventas y explica el motivo, que se muestra dentro del modal.
async function confirmarDesactivacionExistencia(datos: { motivo: string }) {
  if (!existenciaParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/existencias-uniformes/${existenciaParaDesactivar.value.id_uniforme_talla}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarExistencias();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar las existencias';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-existencias-uniformes min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Existencias de Uniformes</h1>
        <p class="text-secondary mb-0">Registrar y modificar las existencias de cada uniforme por talla.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede(MODULO, 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por uniforme o talla…" />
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
          <i class="bi bi-plus-lg me-1"></i>Registrar Existencia Inicial
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver las existencias de uniformes.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="existenciasFiltradas"
        :cargando="cargando"
        :cantidad-columnas="5"
        nombre-entidad-plural="existencias de uniformes"
        :total-sin-filtrar="existencias.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Uniforme</th>
            <th>Talla</th>
            <th class="text-end">Existencias</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: existencia }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">
              {{ existencia.uniforme }}
              <span v-if="existencia.uniforme_estado === 'inactivo'" class="badge bg-secondary-subtle text-secondary ms-1">
                uniforme inactivo
              </span>
            </td>
            <td>
              {{ existencia.talla }}
              <span v-if="existencia.talla_estado === 'inactivo'" class="badge bg-secondary-subtle text-secondary ms-1">
                talla inactiva
              </span>
            </td>
            <td class="text-end">{{ existencia.existencias }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="existencia.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ existencia.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede(MODULO, 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Entrada / salida de existencias"
                  @click="abrirEdicion(existencia)"
                >
                  <i class="bi bi-arrow-left-right"></i>
                </button>
                <button
                  v-if="permisosService.puede(MODULO, existencia.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="existencia.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === existencia.id_uniforme_talla"
                  @click="solicitarCambioEstadoExistencia(existencia)"
                >
                  <i class="bi" :class="existencia.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearExistenciaUniforme
      ref="refCrearExistencia"
      :uniformes="uniformes"
      :tallas="tallas"
      :existencias-registradas="existencias"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarExistencia"
    />

    <ModalMovimientoExistencia
      id="modalMovimientoExistenciaUniforme"
      ref="refEditarExistencia"
      titulo="Entrada / Salida de Existencias"
      :existencia-actual="existenciaSeleccionada?.existencias ?? null"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onRegistrarMovimiento"
    >
      <div class="row">
        <div class="col-8 mb-3">
          <label class="etiqueta-campo form-label">Uniforme</label>
          <input
            :value="existenciaSeleccionada ? capitalizarTexto(existenciaSeleccionada.uniforme) : ''"
            type="text"
            class="form-control"
            disabled
          />
        </div>
        <div class="col-4 mb-3">
          <label class="etiqueta-campo form-label">Talla</label>
          <input :value="existenciaSeleccionada?.talla ?? ''" type="text" class="form-control" disabled />
        </div>
      </div>
    </ModalMovimientoExistencia>

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarExistenciaUniforme"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Existencias"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. ya no se vende esta talla"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó las existencias."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionExistencia"
    >
      <p v-if="existenciaParaDesactivar" class="mb-0">
        ¿Deseas desactivar la talla <strong>{{ existenciaParaDesactivar.talla }}</strong> del uniforme
        <strong>{{ existenciaParaDesactivar.uniforme }}</strong
        >? Dejará de estar disponible para la venta. No se puede desactivar si ya tuvo ventas.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-existencias-uniformes {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

/* Etiquetas de los campos que esta pantalla pasa al slot de ModalMovimientoExistencia. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pagina-existencias-uniformes .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-existencias-uniformes .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-existencias-uniformes .form-control:focus,
.pagina-existencias-uniformes .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-existencias-uniformes thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
