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
import CrearNivelEducativo from './CrearNivelEducativo.vue';
import EditarNivelEducativo from './EditarNivelEducativo.vue';
import HistorialPrecioNivel from './HistorialPrecioNivel.vue';
import type { NivelEducativo, DatosEdicionNivel, DatosNuevoNivel, HistorialPrecioNivel as HistorialPrecio } from './tipos';
import { abrirModal } from '@/utils/modal';

const niveles = ref<NivelEducativo[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarNiveles() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/niveles-educativos');
    niveles.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los niveles educativos';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('nivel-educativo', 'ver')) {
    cargarNiveles();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const nivelSeleccionado = ref<NivelEducativo | null>(null);
const refCrearNivel = ref<InstanceType<typeof CrearNivelEducativo> | null>(null);
const refEditarNivel = ref<InstanceType<typeof EditarNivelEducativo> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const nivelParaDesactivar = ref<NivelEducativo | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoDesactivacion = ref(false);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const nivelesFiltrados = computed(() =>
  niveles.value.filter((n) => {
    const coincideTexto = n.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || n.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => niveles.value.filter((n) => n.estado === 'activo').length);
const totalInactivos = computed(() => niveles.value.filter((n) => n.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Niveles Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Niveles Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Niveles', valor: niveles.value.length, icono: 'bi-layers', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function formatearMonto(monto: number) {
  return `Q ${Number(monto).toFixed(2)}`;
}

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearNivelEducativo');
}

function abrirEdicion(nivel: NivelEducativo) {
  errorEdicion.value = null;
  nivelSeleccionado.value = nivel;
  abrirModal('modalEditarNivelEducativo');
}

async function onGuardarNivel(datos: DatosNuevoNivel) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/niveles-educativos', {
      nombre: datos.nombre,
      monto_mensual: datos.monto_mensual,
    });
    refCrearNivel.value?.cerrar();
    await cargarNiveles();
    refAvisoExito.value?.mostrar('Nivel educativo creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el nivel educativo';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarNivel(datos: DatosEdicionNivel) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/niveles-educativos/${datos.id_nivel}`, {
      nombre: datos.nombre,
      monto_mensual: datos.monto_mensual,
      motivo: datos.motivo ?? null,
      fecha_modificacion: datos.fecha_modificacion ?? null,
    });
    refEditarNivel.value?.cerrar();
    await cargarNiveles();
    refAvisoExito.value?.mostrar('Nivel educativo actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el nivel educativo';
  } finally {
    guardandoEdicion.value = false;
  }
}

const historialPrecio = ref<HistorialPrecio[]>([]);
const nivelHistorialPrecio = ref<string | null>(null);
const cargandoHistorialPrecio = ref(false);
const errorHistorialPrecio = ref<string | null>(null);

async function abrirHistorialPrecio(nivel: NivelEducativo) {
  nivelHistorialPrecio.value = nivel.nombre;
  historialPrecio.value = [];
  errorHistorialPrecio.value = null;
  cargandoHistorialPrecio.value = true;
  abrirModal('modalHistorialPrecioNivel');

  try {
    const response = await api.get(`/niveles-educativos/${nivel.id_nivel}/historial-precio`);
    historialPrecio.value = response.data;
  } catch (err) {
    errorHistorialPrecio.value = 'No se pudo cargar el historial de precio de este nivel';
  } finally {
    cargandoHistorialPrecio.value = false;
  }
}

async function alternarEstadoNivel(nivel: NivelEducativo) {
  idCambiandoEstado.value = nivel.id_nivel;
  error.value = '';

  try {
    const activo = nivel.estado !== 'activo';
    await api.patch(`/niveles-educativos/${nivel.id_nivel}/estado`, { activo });
    await cargarNiveles();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del nivel educativo';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un nivel educativo no pide confirmación (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoNivel(nivel: NivelEducativo) {
  if (nivel.estado === 'activo') {
    nivelParaDesactivar.value = nivel;
    abrirModal('modalConfirmarDesactivarNivel');
    return;
  }
  alternarEstadoNivel(nivel);
}

async function confirmarDesactivacionNivel() {
  if (!nivelParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  await alternarEstadoNivel(nivelParaDesactivar.value);
  confirmandoDesactivacion.value = false;
  refConfirmarDesactivacion.value?.cerrar();
}
</script>

<template>
  <div class="pagina-niveles min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Niveles Educativos</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los niveles educativos del catálogo maestro.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('nivel-educativo', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('nivel-educativo', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Nivel
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('nivel-educativo', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de niveles educativos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="nivelesFiltrados"
        :cargando="cargando"
        :cantidad-columnas="4"
        nombre-entidad-plural="niveles educativos"
        :total-sin-filtrar="niveles.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Monto Mensual</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: nivel }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ nivel.nombre }}</td>
            <td>{{ formatearMonto(nivel.monto_mensual) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="nivel.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ nivel.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('nivel-educativo', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(nivel)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('nivel-educativo', nivel.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="nivel.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === nivel.id_nivel"
                  @click="solicitarCambioEstadoNivel(nivel)"
                >
                  <i class="bi" :class="nivel.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('nivel-educativo', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver historial de precio"
                  @click="abrirHistorialPrecio(nivel)"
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

    <CrearNivelEducativo
      ref="refCrearNivel"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarNivel"
    />

    <EditarNivelEducativo
      ref="refEditarNivel"
      :nivel="nivelSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarNivel"
    />

    <ModalConfirmacion
      id="modalConfirmarDesactivarNivel"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Nivel Educativo"
      :mensaje="`¿Deseas desactivar el nivel educativo &quot;${nivelParaDesactivar?.nombre ?? ''}&quot;? Podrás reactivarlo más adelante.`"
      texto-confirmar="Desactivar"
      texto-confirmando="Desactivando…"
      variante="peligro"
      :confirmando="confirmandoDesactivacion"
      @confirmar="confirmarDesactivacionNivel"
    />

    <HistorialPrecioNivel
      :nivel="nivelHistorialPrecio"
      :historial="historialPrecio"
      :cargando="cargandoHistorialPrecio"
      :error="errorHistorialPrecio"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-niveles {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-niveles .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-niveles .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-niveles .form-control:focus,
.pagina-niveles .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-niveles thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
