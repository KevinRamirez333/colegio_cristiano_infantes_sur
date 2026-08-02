<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import documentoService from '@/services/documento.service';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CrearDocumento from './CrearDocumento.vue';
import EditarDocumento from './EditarDocumento.vue';
import type { Documento, DatosEdicionDocumento, DatosNuevoDocumento } from './tipos';
import { abrirModal } from '@/utils/modal';

const documentos = ref<Documento[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarDocumentos() {
  cargando.value = true;
  error.value = '';

  try {
    documentos.value = await documentoService.obtenerDocumentos();
  } catch (err) {
    error.value = 'No se pudieron cargar los documentos';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('documentos', 'ver')) {
    cargarDocumentos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const documentoSeleccionado = ref<Documento | null>(null);
const refCrearDocumento = ref<InstanceType<typeof CrearDocumento> | null>(null);
const refEditarDocumento = ref<InstanceType<typeof EditarDocumento> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const documentosFiltrados = computed(() =>
  documentos.value.filter((d) => {
    const coincideTexto = d.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || d.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => documentos.value.filter((d) => d.estado === 'activo').length);
const totalInactivos = computed(() => documentos.value.filter((d) => d.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Documentos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Documentos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Documentos', valor: documentos.value.length, icono: 'bi-journal-bookmark', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearDocumento');
}

function abrirEdicion(documento: Documento) {
  errorEdicion.value = null;
  documentoSeleccionado.value = documento;
  abrirModal('modalEditarDocumento');
}

async function onGuardarDocumento(datos: DatosNuevoDocumento) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await documentoService.crearDocumento(datos);
    refCrearDocumento.value?.cerrar();
    await cargarDocumentos();
    refAvisoExito.value?.mostrar('Documento creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el documento';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarDocumento(datos: DatosEdicionDocumento) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await documentoService.actualizarDocumento(datos);
    refEditarDocumento.value?.cerrar();
    await cargarDocumentos();
    refAvisoExito.value?.mostrar('Documento actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el documento';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoDocumento(documento: Documento) {
  idCambiandoEstado.value = documento.id_documento;
  error.value = '';

  try {
    const activo = documento.estado !== 'activo';
    await documentoService.cambiarEstadoDocumento(documento.id_documento, activo);
    await cargarDocumentos();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del documento';
  } finally {
    idCambiandoEstado.value = null;
  }
}
</script>

<template>
  <div class="pagina-documentos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Documentos</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los documentos del catálogo maestro.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('documentos', 'ver')" class="d-flex flex-wrap gap-2">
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
          v-if="permisosService.puede('documentos', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Documento
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('documentos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de documentos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="documentosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="4"
        nombre-entidad-plural="documentos"
        :total-sin-filtrar="documentos.length"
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
        <template #fila="{ item: documento }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ documento.nombre }}</td>
            <td>{{ documento.descripcion || '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="documento.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ documento.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('documentos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(documento)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('documentos', documento.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="documento.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === documento.id_documento"
                  @click="alternarEstadoDocumento(documento)"
                >
                  <i class="bi" :class="documento.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearDocumento
      ref="refCrearDocumento"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarDocumento"
    />

    <EditarDocumento
      ref="refEditarDocumento"
      :documento="documentoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarDocumento"
    />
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
