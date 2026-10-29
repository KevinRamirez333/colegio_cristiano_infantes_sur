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
import CrearTipoDocumento from './CrearTipoDocumento.vue';
import EditarTipoDocumento from './EditarTipoDocumento.vue';
import type { TipoDocumento, DatosEdicionTipoDocumento, DatosNuevoTipoDocumento } from './tipos';
import { abrirModal } from '@/utils/modal';

const tiposDocumento = ref<TipoDocumento[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarTiposDocumento() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/tipos-documento');
    tiposDocumento.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los tipos de documento';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('tipos-de-documento', 'ver')) {
    cargarTiposDocumento();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const tipoDocumentoSeleccionado = ref<TipoDocumento | null>(null);
const refCrearTipoDocumento = ref<InstanceType<typeof CrearTipoDocumento> | null>(null);
const refEditarTipoDocumento = ref<InstanceType<typeof EditarTipoDocumento> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const tipoDocumentoParaDesactivar = ref<TipoDocumento | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const tiposDocumentoFiltrados = computed(() =>
  tiposDocumento.value.filter((d) => {
    const coincideTexto = d.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || d.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => tiposDocumento.value.filter((d) => d.estado === 'activo').length);
const totalInactivos = computed(() => tiposDocumento.value.filter((d) => d.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Tipos de Documento Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Tipos de Documento Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Tipos de Documento', valor: tiposDocumento.value.length, icono: 'bi-journal-bookmark', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearTipoDocumento');
}

function abrirEdicion(tipoDocumento: TipoDocumento) {
  errorEdicion.value = null;
  tipoDocumentoSeleccionado.value = tipoDocumento;
  abrirModal('modalEditarTipoDocumento');
}

async function onGuardarTipoDocumento(datos: DatosNuevoTipoDocumento) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/tipos-documento', datos);
    refCrearTipoDocumento.value?.cerrar();
    await cargarTiposDocumento();
    refAvisoExito.value?.mostrar('Tipo de documento creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el tipo de documento';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarTipoDocumento(datos: DatosEdicionTipoDocumento) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/tipos-documento/${datos.id_tipo_documento}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refEditarTipoDocumento.value?.cerrar();
    await cargarTiposDocumento();
    refAvisoExito.value?.mostrar('Tipo de documento actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el tipo de documento';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarTipoDocumento(tipoDocumento: TipoDocumento) {
  idCambiandoEstado.value = tipoDocumento.id_tipo_documento;
  error.value = '';

  try {
    await api.patch(`/tipos-documento/${tipoDocumento.id_tipo_documento}/estado`, { activo: true });
    await cargarTiposDocumento();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del tipo de documento';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un tipo de documento no pide confirmación ni motivo (acción de bajo riesgo);
// desactivarlo sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoTipoDocumento(tipoDocumento: TipoDocumento) {
  if (tipoDocumento.estado === 'activo') {
    errorDesactivacion.value = null;
    tipoDocumentoParaDesactivar.value = tipoDocumento;
    abrirModal('modalConfirmarDesactivarTipoDocumento');
    return;
  }
  activarTipoDocumento(tipoDocumento);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el tipo de documento y la fecha.
async function confirmarDesactivacionTipoDocumento(datos: { motivo: string }) {
  if (!tipoDocumentoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/tipos-documento/${tipoDocumentoParaDesactivar.value.id_tipo_documento}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarTiposDocumento();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el tipo de documento';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-documentos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Tipos de Documento</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los tipos de documento del catálogo maestro.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('tipos-de-documento', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('tipos-de-documento', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Tipo de Documento
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('tipos-de-documento', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de tipos de documento.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="tiposDocumentoFiltrados"
        :cargando="cargando"
        :cantidad-columnas="4"
        nombre-entidad-plural="tipos de documento"
        :total-sin-filtrar="tiposDocumento.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Descripción</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: tipoDocumento }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ tipoDocumento.nombre }}</td>
            <td>{{ tipoDocumento.descripcion || '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="tipoDocumento.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ tipoDocumento.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('tipos-de-documento', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(tipoDocumento)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('tipos-de-documento', tipoDocumento.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="tipoDocumento.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === tipoDocumento.id_tipo_documento"
                  @click="solicitarCambioEstadoTipoDocumento(tipoDocumento)"
                >
                  <i class="bi" :class="tipoDocumento.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearTipoDocumento
      ref="refCrearTipoDocumento"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarTipoDocumento"
    />

    <EditarTipoDocumento
      ref="refEditarTipoDocumento"
      :tipo-documento="tipoDocumentoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarTipoDocumento"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarTipoDocumento"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Tipo de Documento"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. ya no se solicita este documento"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el tipo de documento."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionTipoDocumento"
    >
      <p v-if="tipoDocumentoParaDesactivar" class="mb-0">
        ¿Deseas desactivar el tipo de documento <strong>{{ tipoDocumentoParaDesactivar.nombre }}</strong
        >? Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-documentos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-documentos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-documentos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-documentos .form-control:focus,
.pagina-documentos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-documentos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
