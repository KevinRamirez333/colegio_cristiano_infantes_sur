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
import CrearUniforme from './CrearUniforme.vue';
import EditarUniforme from './EditarUniforme.vue';
import HistorialPrecioUniforme from './HistorialPrecioUniforme.vue';
import type {
  Uniforme,
  DatosEdicionUniforme,
  DatosNuevoUniforme,
  HistorialPrecioUniforme as HistorialPrecio,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { fechaHoraLocalAhora } from '@/utils/fechaLocal';

const uniformes = ref<Uniforme[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarUniformes() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/uniformes');
    uniformes.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los uniformes';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('uniformes', 'ver')) {
    cargarUniformes();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const uniformeSeleccionado = ref<Uniforme | null>(null);
const refCrearUniforme = ref<InstanceType<typeof CrearUniforme> | null>(null);
const refEditarUniforme = ref<InstanceType<typeof EditarUniforme> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const uniformeParaDesactivar = ref<Uniforme | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoDesactivacion = ref(false);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const uniformesFiltrados = computed(() =>
  uniformes.value.filter((u) => {
    const coincideTexto = u.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || u.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => uniformes.value.filter((u) => u.estado === 'activo').length);
const totalInactivos = computed(() => uniformes.value.filter((u) => u.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Uniformes Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Uniformes Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Uniformes', valor: uniformes.value.length, icono: 'bi-bag-check', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearUniforme');
}

function abrirEdicion(uniforme: Uniforme) {
  errorEdicion.value = null;
  uniformeSeleccionado.value = uniforme;
  abrirModal('modalEditarUniforme');
}

async function onGuardarUniforme(datos: DatosNuevoUniforme) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/uniformes', {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      monto: datos.monto,
      existencias: datos.existencias,
    });
    refCrearUniforme.value?.cerrar();
    await cargarUniformes();
    refAvisoExito.value?.mostrar('Uniforme creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el uniforme';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarUniforme(datos: DatosEdicionUniforme) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/uniformes/${datos.id_uniforme}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      monto: datos.monto,
      existencias: datos.existencias,
      motivo: datos.motivo,
      // Solo se manda fecha_modificacion cuando hay motivo (o sea, cuando el monto
      // cambió): si no cambió, el backend no escribe historial y este campo se ignora.
      fecha_modificacion: datos.motivo ? fechaHoraLocalAhora() : undefined,
    });
    refEditarUniforme.value?.cerrar();
    await cargarUniformes();
    refAvisoExito.value?.mostrar('Uniforme actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el uniforme';
  } finally {
    guardandoEdicion.value = false;
  }
}

// --- Historial de precio del uniforme ---
const uniformeSeleccionadoHistorial = ref<Uniforme | null>(null);
const historialPrecio = ref<HistorialPrecio[]>([]);
const cargandoHistorialPrecio = ref(false);
const errorHistorialPrecio = ref<string | null>(null);

async function abrirHistorialPrecio(uniforme: Uniforme) {
  uniformeSeleccionadoHistorial.value = uniforme;
  historialPrecio.value = [];
  errorHistorialPrecio.value = null;
  cargandoHistorialPrecio.value = true;
  abrirModal('modalHistorialPrecioUniforme');

  try {
    const response = await api.get(`/uniformes/${uniforme.id_uniforme}/historial`);
    historialPrecio.value = response.data;
  } catch (err) {
    errorHistorialPrecio.value = 'No se pudo cargar el historial de este uniforme';
  } finally {
    cargandoHistorialPrecio.value = false;
  }
}

async function alternarEstadoUniforme(uniforme: Uniforme) {
  idCambiandoEstado.value = uniforme.id_uniforme;
  error.value = '';

  try {
    const activo = uniforme.estado !== 'activo';
    await api.patch(`/uniformes/${uniforme.id_uniforme}/estado`, { activo });
    await cargarUniformes();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del uniforme';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un uniforme no pide confirmación (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoUniforme(uniforme: Uniforme) {
  if (uniforme.estado === 'activo') {
    uniformeParaDesactivar.value = uniforme;
    abrirModal('modalConfirmarDesactivarUniforme');
    return;
  }
  alternarEstadoUniforme(uniforme);
}

async function confirmarDesactivacionUniforme() {
  if (!uniformeParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  await alternarEstadoUniforme(uniformeParaDesactivar.value);
  confirmandoDesactivacion.value = false;
  refConfirmarDesactivacion.value?.cerrar();
}
</script>

<template>
  <div class="pagina-uniformes min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Uniformes</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar el catálogo de precios de uniformes.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('uniformes', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('uniformes', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Uniforme
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('uniformes', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de uniformes.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="uniformesFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="uniformes"
        :total-sin-filtrar="uniformes.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Descripción</th>
            <th class="text-end">Precio</th>
            <th class="text-end">Existencias</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: uniforme }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ uniforme.nombre }}</td>
            <td class="text-secondary">{{ uniforme.descripcion || '—' }}</td>
            <td class="text-end">Q{{ Number(uniforme.monto).toFixed(2) }}</td>
            <td class="text-end">{{ uniforme.existencias }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="uniforme.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ uniforme.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('uniformes', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(uniforme)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('uniformes', uniforme.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="uniforme.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === uniforme.id_uniforme"
                  @click="solicitarCambioEstadoUniforme(uniforme)"
                >
                  <i class="bi" :class="uniforme.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('uniformes', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver historial de precio"
                  @click="abrirHistorialPrecio(uniforme)"
                >
                  <i class="bi bi-clock-history"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearUniforme
      ref="refCrearUniforme"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarUniforme"
    />

    <EditarUniforme
      ref="refEditarUniforme"
      :uniforme="uniformeSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarUniforme"
    />

    <ModalConfirmacion
      id="modalConfirmarDesactivarUniforme"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Uniforme"
      :mensaje="`¿Deseas desactivar el uniforme &quot;${uniformeParaDesactivar?.nombre ?? ''}&quot;? Podrás reactivarlo más adelante.`"
      texto-confirmar="Desactivar"
      texto-confirmando="Desactivando…"
      variante="peligro"
      :confirmando="confirmandoDesactivacion"
      @confirmar="confirmarDesactivacionUniforme"
    />

    <HistorialPrecioUniforme
      :uniforme="uniformeSeleccionadoHistorial?.nombre ?? null"
      :historial="historialPrecio"
      :cargando="cargandoHistorialPrecio"
      :error="errorHistorialPrecio"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-uniformes {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-uniformes .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-uniformes .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-uniformes .form-control:focus,
.pagina-uniformes .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-uniformes thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
