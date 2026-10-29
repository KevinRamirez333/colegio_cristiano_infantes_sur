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
import CrearPaquete from './CrearPaquete.vue';
import EditarPaquete from './EditarPaquete.vue';
import LibrosDelPaquete from './LibrosDelPaquete.vue';
import type {
  Paquete,
  DatosEdicionPaquete,
  DatosNuevoPaquete,
  GradoDisponible,
  LibroDelGrado,
  LibroDePaquete,
  DatosAsignarLibro,
  DatosDesactivarLibro,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const paquetes = ref<Paquete[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPaquetes() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/paquetes');
    paquetes.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los paquetes';
  } finally {
    cargando.value = false;
  }
}

const gradosDisponibles = ref<GradoDisponible[]>([]);

async function cargarGradosDisponibles() {
  try {
    const response = await api.get('/grados/selector');
    gradosDisponibles.value = response.data as GradoDisponible[];
  } catch (err) {
    // El catálogo de grados es solo para poblar el <select> del formulario; si
    // falla, el select simplemente queda vacío y no bloquea el resto de la pantalla.
  }
}

onMounted(() => {
  if (permisosService.puede('paquetes', 'ver')) {
    cargarPaquetes();
  }
  cargarGradosDisponibles();
});

const busqueda = ref('');
const filtroEstado = ref('');
const paqueteSeleccionado = ref<Paquete | null>(null);
const refCrearPaquete = ref<InstanceType<typeof CrearPaquete> | null>(null);
const refEditarPaquete = ref<InstanceType<typeof EditarPaquete> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const paqueteParaDesactivar = ref<Paquete | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const generandoReporteCatalogo = ref(false);

async function generarReporteCatalogo() {
  error.value = '';
  generandoReporteCatalogo.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/paquetes/reportes/catalogo', {
      params: { fechaGeneracion },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ?? 'reporte-catalogo-paquetes.pdf';

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
  } catch (err) {
    error.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporteCatalogo.value = false;
  }
}

const paquetesFiltrados = computed(() =>
  paquetes.value.filter((p) => {
    const coincideTexto = p.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || p.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => paquetes.value.filter((p) => p.estado === 'activo').length);
const totalInactivos = computed(() => paquetes.value.filter((p) => p.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Paquetes Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Paquetes Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Paquetes', valor: paquetes.value.length, icono: 'bi-box-seam', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearPaquete');
}

function abrirEdicion(paquete: Paquete) {
  errorEdicion.value = null;
  paqueteSeleccionado.value = paquete;
  abrirModal('modalEditarPaquete');
}

async function onGuardarPaquete(datos: DatosNuevoPaquete) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/paquetes', {
      id_grado: datos.id_grado,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refCrearPaquete.value?.cerrar();
    await cargarPaquetes();
    refAvisoExito.value?.mostrar('Paquete creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el paquete';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarPaquete(datos: DatosEdicionPaquete) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/paquetes/${datos.id_paquete}`, {
      id_grado: datos.id_grado,
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    });
    refEditarPaquete.value?.cerrar();
    await cargarPaquetes();
    refAvisoExito.value?.mostrar('Paquete actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el paquete';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarPaquete(paquete: Paquete) {
  idCambiandoEstado.value = paquete.id_paquete;
  error.value = '';

  try {
    await api.patch(`/paquetes/${paquete.id_paquete}/estado`, { activo: true });
    await cargarPaquetes();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del paquete';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un paquete no pide confirmación ni motivo (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoPaquete(paquete: Paquete) {
  if (paquete.estado === 'activo') {
    errorDesactivacion.value = null;
    paqueteParaDesactivar.value = paquete;
    abrirModal('modalConfirmarDesactivarPaquete');
    return;
  }
  activarPaquete(paquete);
}

// El backend exige el motivo y lo guarda en la bitácora junto con el paquete y la fecha.
async function confirmarDesactivacionPaquete(datos: { motivo: string }) {
  if (!paqueteParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/paquetes/${paqueteParaDesactivar.value.id_paquete}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarPaquetes();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar el paquete';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}

// --- Libros del paquete (vinculación paquete_libros, con cascada por grado) ---

const refLibrosDelPaquete = ref<InstanceType<typeof LibrosDelPaquete> | null>(null);
const paqueteSeleccionadoLibros = ref<Paquete | null>(null);
const librosDelGrado = ref<LibroDelGrado[]>([]);
const librosDelPaquete = ref<LibroDePaquete[]>([]);
const cargandoLibrosDelPaquete = ref(false);
const guardandoLibroDelPaquete = ref(false);
const errorLibrosDelPaquete = ref<string | null>(null);
const idDesactivandoLibroDelPaquete = ref<number | null>(null);

async function cargarLibrosDelPaquete(paquete: Paquete) {
  cargandoLibrosDelPaquete.value = true;
  errorLibrosDelPaquete.value = null;

  try {
    const [librosDelGradoResponse, librosDelPaqueteResponse] = await Promise.all([
      api.get(`/grados/${paquete.id_grado}/libros`),
      api.get(`/paquetes/${paquete.id_paquete}/libros`),
    ]);
    librosDelGrado.value = librosDelGradoResponse.data;
    librosDelPaquete.value = librosDelPaqueteResponse.data;
  } catch (err) {
    errorLibrosDelPaquete.value = 'No se pudieron cargar los libros vinculados';
  } finally {
    cargandoLibrosDelPaquete.value = false;
  }
}

function abrirLibrosDePaquete(paquete: Paquete) {
  errorLibrosDelPaquete.value = null;
  paqueteSeleccionadoLibros.value = paquete;
  librosDelGrado.value = [];
  librosDelPaquete.value = [];
  abrirModal('modalLibrosDePaquete');
  cargarLibrosDelPaquete(paquete);
}

async function onAsignarLibro(datos: DatosAsignarLibro) {
  if (!paqueteSeleccionadoLibros.value) {
    return;
  }
  errorLibrosDelPaquete.value = null;
  guardandoLibroDelPaquete.value = true;

  try {
    await api.put(`/paquetes/${datos.id_paquete}/libros/${datos.id_libro}`);
    await cargarLibrosDelPaquete(paqueteSeleccionadoLibros.value);
  } catch (err: any) {
    errorLibrosDelPaquete.value = err.response?.data?.message ?? 'No se pudo vincular el libro';
  } finally {
    guardandoLibroDelPaquete.value = false;
  }
}

async function onDesactivarLibro(datos: DatosDesactivarLibro) {
  if (!paqueteSeleccionadoLibros.value) {
    return;
  }
  idDesactivandoLibroDelPaquete.value = datos.id_libro;
  errorLibrosDelPaquete.value = null;

  try {
    await api.patch(`/paquetes/${datos.id_paquete}/libros/${datos.id_libro}/estado`);
    await cargarLibrosDelPaquete(paqueteSeleccionadoLibros.value);
  } catch (err: any) {
    errorLibrosDelPaquete.value = err.response?.data?.message ?? 'No se pudo desvincular el libro';
  } finally {
    idDesactivandoLibroDelPaquete.value = null;
  }
}
</script>

<template>
  <div class="pagina-paquetes min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Paquetes</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los paquetes de libros por grado.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('paquetes', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button
            v-if="permisosService.puede('paquetes', 'reporte-catalogo')"
            type="button"
            class="btn btn-outline-primary"
            :disabled="generandoReporteCatalogo"
            @click="generarReporteCatalogo"
          >
            <span
              v-if="generandoReporteCatalogo"
              class="spinner-border spinner-border-sm me-1"
              role="status"
              aria-hidden="true"
            ></span>
            <i v-else class="bi bi-file-earmark-pdf me-1"></i>
            {{ generandoReporteCatalogo ? 'Generando…' : 'Generar Reporte' }}
          </button>
          <button
            v-if="permisosService.puede('paquetes', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Paquete
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('paquetes', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de paquetes.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="paquetesFiltrados"
        :cargando="cargando"
        :cantidad-columnas="7"
        nombre-entidad-plural="paquetes"
        :total-sin-filtrar="paquetes.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Grado</th>
            <th>Descripción</th>
            <th class="text-end">Precio</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: paquete }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ paquete.nombre }}</td>
            <td class="text-capitalize">{{ paquete.grado }}</td>
            <td>{{ paquete.descripcion || '—' }}</td>
            <td class="text-end">Q{{ Number(paquete.monto ?? 0).toFixed(2) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="paquete.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ paquete.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('paquetes', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(paquete)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('paquetes', paquete.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="paquete.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === paquete.id_paquete"
                  @click="solicitarCambioEstadoPaquete(paquete)"
                >
                  <i class="bi" :class="paquete.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('paquetes', 'gestionar-libros')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Libros del paquete"
                  @click="abrirLibrosDePaquete(paquete)"
                >
                  <i class="bi bi-journals"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearPaquete
      ref="refCrearPaquete"
      :grados="gradosDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPaquete"
    />

    <EditarPaquete
      ref="refEditarPaquete"
      :paquete="paqueteSeleccionado"
      :grados="gradosDisponibles"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarPaquete"
    />

    <LibrosDelPaquete
      ref="refLibrosDelPaquete"
      :paquete="paqueteSeleccionadoLibros"
      :catalogo="librosDelGrado"
      :vinculados="librosDelPaquete"
      :cargando="cargandoLibrosDelPaquete"
      :guardando="guardandoLibroDelPaquete"
      :id-desactivando="idDesactivandoLibroDelPaquete"
      :error="errorLibrosDelPaquete"
      @asignar="onAsignarLibro"
      @desactivar="onDesactivarLibro"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarPaquete"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Paquete"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. el paquete ya no se ofrece este ciclo"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó el paquete."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionPaquete"
    >
      <p v-if="paqueteParaDesactivar" class="mb-0">
        ¿Deseas desactivar el paquete <strong>{{ paqueteParaDesactivar.nombre }}</strong
        >? Podrás reactivarlo más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-paquetes {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-paquetes .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-paquetes .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-paquetes .form-control:focus,
.pagina-paquetes .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-paquetes thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
