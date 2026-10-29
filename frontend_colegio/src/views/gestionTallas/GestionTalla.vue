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
import CrearTalla from './CrearTalla.vue';
import EditarTalla from './EditarTalla.vue';
import type { DatosEdicionTalla, DatosNuevaTalla, Talla } from './tipos';
import { abrirModal } from '@/utils/modal';

const MODULO = 'Tallas';

const tallas = ref<Talla[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarTallas() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/tallas');
    tallas.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las tallas';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'ver')) {
    cargarTallas();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const tallaSeleccionada = ref<Talla | null>(null);
const refCrearTalla = ref<InstanceType<typeof CrearTalla> | null>(null);
const refEditarTalla = ref<InstanceType<typeof EditarTalla> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const tallaParaDesactivar = ref<Talla | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const tallasFiltradas = computed(() =>
  tallas.value.filter((t) => {
    const coincideTexto = t.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || t.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => tallas.value.filter((t) => t.estado === 'activo').length);
const totalInactivos = computed(() => tallas.value.filter((t) => t.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Tallas Activas', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Tallas Inactivas', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Tallas', valor: tallas.value.length, icono: 'bi-rulers', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearTalla');
}

function abrirEdicion(talla: Talla) {
  errorEdicion.value = null;
  tallaSeleccionada.value = talla;
  abrirModal('modalEditarTalla');
}

async function onGuardarTalla(datos: DatosNuevaTalla) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/tallas', {
      nombre: datos.nombre,
    });
    refCrearTalla.value?.cerrar();
    await cargarTallas();
    refAvisoExito.value?.mostrar('Talla creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la talla';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarTalla(datos: DatosEdicionTalla) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/tallas/${datos.id_talla}`, {
      nombre: datos.nombre,
    });
    refEditarTalla.value?.cerrar();
    await cargarTallas();
    refAvisoExito.value?.mostrar('Talla actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la talla';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarTalla(talla: Talla) {
  idCambiandoEstado.value = talla.id_talla;
  error.value = '';

  try {
    await api.patch(`/tallas/${talla.id_talla}/estado`, { activo: true });
    await cargarTallas();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la talla';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar una talla no pide confirmación ni motivo (acción de bajo riesgo); desactivarla
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoTalla(talla: Talla) {
  if (talla.estado === 'activo') {
    errorDesactivacion.value = null;
    tallaParaDesactivar.value = talla;
    abrirModal('modalConfirmarDesactivarTalla');
    return;
  }
  activarTalla(talla);
}

// El backend exige el motivo y lo guarda en la bitácora. También bloquea desactivar una talla que
// ya tuvo ventas y explica el motivo, que se muestra dentro del modal.
async function confirmarDesactivacionTalla(datos: { motivo: string }) {
  if (!tallaParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/tallas/${tallaParaDesactivar.value.id_talla}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarTallas();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar la talla';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-tallas min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Tallas</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar las tallas disponibles para los uniformes.</p>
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
          <i class="bi bi-plus-lg me-1"></i>Nueva Talla
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de tallas.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="tallasFiltradas"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="tallas"
        :total-sin-filtrar="tallas.length"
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
        <template #fila="{ item: talla }">
          <tr>
            <td class="fw-semibold text-dark">{{ talla.nombre }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="talla.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ talla.estado === 'activo' ? 'ACTIVA' : 'INACTIVA' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede(MODULO, 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(talla)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede(MODULO, talla.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="talla.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === talla.id_talla"
                  @click="solicitarCambioEstadoTalla(talla)"
                >
                  <i class="bi" :class="talla.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearTalla
      ref="refCrearTalla"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarTalla"
    />

    <EditarTalla
      ref="refEditarTalla"
      :talla="tallaSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarTalla"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarTalla"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Talla"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. ya no se manda a confeccionar esta talla"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó la talla."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionTalla"
    >
      <p v-if="tallaParaDesactivar" class="mb-0">
        ¿Deseas desactivar la talla <strong>{{ tallaParaDesactivar.nombre }}</strong
        >? Podrás reactivarla más adelante. No se puede desactivar una talla que ya tuvo ventas.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-tallas {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-tallas .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-tallas .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-tallas .form-control:focus,
.pagina-tallas .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-tallas thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
