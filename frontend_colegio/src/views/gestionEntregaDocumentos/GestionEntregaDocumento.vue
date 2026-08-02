<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import documentoService from '@/services/documento.service';
import entregaDocumentoService from '@/services/entregaDocumento.service';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CrearEntregaDocumento from './CrearEntregaDocumento.vue';
import EditarEntregaDocumento from './EditarEntregaDocumento.vue';
import type { Documento } from '@/views/gestionDocumentos/tipos';
import type { AlumnoDisponible, CicloEscolarActivo, DatosEdicionEntrega, DatosNuevaEntrega, EntregaDocumento } from './tipos';
import { abrirModal } from '@/utils/modal';

const entregas = ref<EntregaDocumento[]>([]);
const catalogoAlumnos = ref<AlumnoDisponible[]>([]);
const catalogoDocumentos = ref<Documento[]>([]);
const cicloActivo = ref<CicloEscolarActivo | null>(null);
const cargando = ref(false);
const error = ref('');

async function cargarEntregas() {
  cargando.value = true;
  error.value = '';

  try {
    entregas.value = await entregaDocumentoService.obtenerEntregas();
  } catch (err) {
    error.value = 'No se pudieron cargar las entregas de documentos';
  } finally {
    cargando.value = false;
  }
}

async function cargarCatalogoAlumnos() {
  try {
    const response = await api.get('/alumnos');
    catalogoAlumnos.value = response.data;
  } catch (err) {
    // El catálogo solo alimenta el buscador de CrearEntregaDocumento; si falla, el
    // listado de entregas (lo importante de esta pantalla) igual se ve.
  }
}

async function cargarCatalogoDocumentos() {
  try {
    catalogoDocumentos.value = await documentoService.obtenerDocumentos();
  } catch (err) {
    catalogoDocumentos.value = [];
  }
}

async function cargarCicloActivo() {
  try {
    const response = await api.get('/ciclo-escolar');
    const ciclo = (response.data as Array<{ id_ciclo: number; anio: number; estado: string }>).find(
      (c) => c.estado === 'activo',
    );
    cicloActivo.value = ciclo ? { id_ciclo: ciclo.id_ciclo, anio: ciclo.anio } : null;
  } catch (err) {
    cicloActivo.value = null;
  }
}

onMounted(() => {
  if (permisosService.puede('entregas de documentos', 'ver')) {
    cargarEntregas();
  }
  cargarCatalogoDocumentos();
  if (permisosService.puede('entregas de documentos', 'crear')) {
    cargarCatalogoAlumnos();
    cargarCicloActivo();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const entregaSeleccionada = ref<EntregaDocumento | null>(null);
const refCrearEntregaDocumento = ref<InstanceType<typeof CrearEntregaDocumento> | null>(null);
const refEditarEntregaDocumento = ref<InstanceType<typeof EditarEntregaDocumento> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

function nombreDocumento(id_documento: number): string {
  return catalogoDocumentos.value.find((d) => d.id_documento === id_documento)?.nombre ?? `Documento #${id_documento}`;
}

const entregasFiltradas = computed(() =>
  entregas.value.filter((e) => {
    const texto = busqueda.value.toLowerCase();
    const coincideTexto =
      !texto ||
      e.nombre.toLowerCase().includes(texto) ||
      e.apellido.toLowerCase().includes(texto) ||
      nombreDocumento(e.id_documento).toLowerCase().includes(texto);
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalPendientes = computed(() => entregas.value.filter((e) => e.estado === 'pendiente').length);
const totalEntregados = computed(() => entregas.value.filter((e) => e.estado === 'entregado').length);
const totalIncompletos = computed(() => entregas.value.filter((e) => e.estado === 'incompleto').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Pendientes', valor: totalPendientes.value, icono: 'bi-hourglass-split', clase: 'bg-warning-subtle text-warning-emphasis' },
  { etiqueta: 'Entregados', valor: totalEntregados.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Incompletos', valor: totalIncompletos.value, icono: 'bi-exclamation-octagon', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Entregas', valor: entregas.value.length, icono: 'bi-clipboard-data', clase: 'bg-secondary-subtle text-secondary' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearEntregaDocumento');
}

function abrirEdicion(entrega: EntregaDocumento) {
  errorEdicion.value = null;
  entregaSeleccionada.value = entrega;
  abrirModal('modalEditarEntregaDocumento');
}

async function onGuardarEntrega(datos: DatosNuevaEntrega) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await entregaDocumentoService.crearEntrega(datos);
    refCrearEntregaDocumento.value?.cerrar();
    await cargarEntregas();
    refAvisoExito.value?.mostrar('Entrega registrada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar la entrega';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarEntrega(datos: DatosEdicionEntrega) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await entregaDocumentoService.editarEntrega(datos);
    refEditarEntregaDocumento.value?.cerrar();
    await cargarEntregas();
    refAvisoExito.value?.mostrar('Entrega actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la entrega';
  } finally {
    guardandoEdicion.value = false;
  }
}
</script>

<template>
  <div class="pagina-entregas min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Entregas de Documentos</h1>
        <p class="text-secondary mb-0">Registrar y actualizar el estado de la entrega de documentos por alumno.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('entregas de documentos', 'ver')" class="d-flex flex-wrap gap-2">
          <div class="input-group" style="max-width: 320px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por alumno o documento…"
            />
          </div>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="entregado">Entregado</option>
            <option value="incompleto">Incompleto</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('entregas de documentos', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nueva Entrega
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('entregas de documentos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de entregas de documentos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

      <TablaListado
        :items="entregasFiltradas"
        :cargando="cargando"
        :cantidad-columnas="5"
        nombre-entidad-plural="entregas de documentos"
        :total-sin-filtrar="entregas.length"
        :total-activos="totalEntregados"
        :total-inactivos="totalPendientes + totalIncompletos"
        etiqueta-activos="Entregados"
        etiqueta-inactivos="Por entregar"
      >
        <template #encabezado>
          <tr>
            <th>Alumno</th>
            <th>Documento</th>
            <th>Fecha de Entrega</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: entrega }">
          <tr>
            <td>
              <div class="fw-semibold text-dark">{{ entrega.nombre }} {{ entrega.apellido }}</div>
              <div class="small text-secondary">{{ entrega.id_alumno }}</div>
            </td>
            <td>{{ nombreDocumento(entrega.id_documento) }}</td>
            <td>{{ entrega.fecha_entrega ? String(entrega.fecha_entrega).slice(0, 10) : '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-success-subtle text-success': entrega.estado === 'entregado',
                  'bg-warning-subtle text-warning-emphasis': entrega.estado === 'pendiente',
                  'bg-danger-subtle text-danger': entrega.estado === 'incompleto',
                }"
              >
                {{ entrega.estado.toUpperCase() }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('entregas de documentos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(entrega)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearEntregaDocumento
      ref="refCrearEntregaDocumento"
      :catalogo-alumnos="catalogoAlumnos"
      :catalogo-documentos="catalogoDocumentos"
      :ciclo-activo="cicloActivo"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEntrega"
    />

    <EditarEntregaDocumento
      ref="refEditarEntregaDocumento"
      :entrega="entregaSeleccionada"
      :nombre-documento="entregaSeleccionada ? nombreDocumento(entregaSeleccionada.id_documento) : ''"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarEntrega"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-entregas {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-entregas .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-entregas .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-entregas .form-control:focus,
.pagina-entregas .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-entregas thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
