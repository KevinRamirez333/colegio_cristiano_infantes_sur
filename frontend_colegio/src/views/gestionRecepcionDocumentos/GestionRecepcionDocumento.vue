<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import CrearRecepcionDocumento from './CrearRecepcionDocumento.vue';
import EditarRecepcionDocumento from './EditarRecepcionDocumento.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import ModalMotivoAnulacion from '@/components/modales/ModalMotivoAnulacion.vue';
import type { HistorialAnulacion } from '@/components/modales/tiposModales';
import ModalReporteDocumentacion from '@/views/gestionReportes/reportesAcademicos/reportesRecepcionDocumentos/ModalReporteDocumentacion.vue';
import type { TipoDocumento } from '@/views/gestionTiposDocumento/tipos';
import type {
  CicloOpcionReporte,
  FiltrosReporteDocumentacion,
} from '@/views/gestionReportes/reportesAcademicos/reportesRecepcionDocumentos/tipos';
import type { AlumnoDisponible, CicloEscolarActivo, DatosEdicionRecepcion, DatosNuevaRecepcion, RecepcionDocumento } from './tipos';
import { abrirModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { formatearFecha } from '@/utils/formatearFecha.ts';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const recepciones = ref<RecepcionDocumento[]>([]);
const catalogoAlumnos = ref<AlumnoDisponible[]>([]);
const catalogoTiposDocumento = ref<TipoDocumento[]>([]);
const cicloActivo = ref<CicloEscolarActivo | null>(null);
const cargando = ref(false);
const error = ref('');

async function cargarRecepciones() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/recepcion-documentos');
    recepciones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las recepciones de documentos';
  } finally {
    cargando.value = false;
  }
}

async function cargarCatalogoAlumnos() {
  try {
    const response = await api.get('/alumnos/selector');
    catalogoAlumnos.value = response.data;
  } catch (err) {
    // El catálogo solo alimenta el buscador de CrearRecepcionDocumento; si falla, el
    // listado de recepciones (lo importante de esta pantalla) igual se ve.
  }
}

async function cargarCatalogoTiposDocumento() {
  try {
    const response = await api.get('/tipos-documento');
    catalogoTiposDocumento.value = response.data;
  } catch (err) {
    catalogoTiposDocumento.value = [];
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

// Catálogo propio del reporte: a diferencia de cicloActivo (usado al crear una
// recepción), el reporte debe poder consultar también un ciclo ya cerrado.
const ciclosReporte = ref<CicloOpcionReporte[]>([]);
async function cargarCiclosReporte() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclosReporte.value = response.data;
  } catch {
    ciclosReporte.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('recepcion-de-documentos', 'ver')) {
    cargarRecepciones();
  }
  cargarCatalogoTiposDocumento();
  if (permisosService.puede('recepcion-de-documentos', 'crear')) {
    cargarCatalogoAlumnos();
    cargarCicloActivo();
  }
  if (permisosService.puede('recepcion-de-documentos', 'reporte-documentacion')) {
    cargarCiclosReporte();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const filtroRegistro = ref('');
const recepcionSeleccionada = ref<RecepcionDocumento | null>(null);
const refCrearRecepcionDocumento = ref<InstanceType<typeof CrearRecepcionDocumento> | null>(null);
const refEditarRecepcionDocumento = ref<InstanceType<typeof EditarRecepcionDocumento> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const recepcionParaAnular = ref<RecepcionDocumento | null>(null);
const anulando = ref(false);
const refConfirmarAnulacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const errorAnulacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

function nombreTipoDocumento(id_tipo_documento: number): string {
  const nombre = catalogoTiposDocumento.value.find(
    (d) => d.id_tipo_documento === id_tipo_documento,
  )?.nombre;
  return nombre ? capitalizarTexto(nombre) : `Documento #${id_tipo_documento}`;
}

const recepcionesFiltradas = computed(() =>
  recepciones.value.filter((r) => {
    const texto = busqueda.value.toLowerCase();
    const coincideTexto =
      !texto ||
      r.nombre.toLowerCase().includes(texto) ||
      r.apellido.toLowerCase().includes(texto) ||
      `${r.encargado_nombre} ${r.encargado_apellido}`.toLowerCase().includes(texto) ||
      nombreTipoDocumento(r.id_tipo_documento).toLowerCase().includes(texto);
    const coincideEstado = !filtroEstado.value || r.estado === filtroEstado.value;
    const coincideRegistro = !filtroRegistro.value || r.estadoRegistro === filtroRegistro.value;
    return coincideTexto && coincideEstado && coincideRegistro;
  }),
);

const totalPendientes = computed(() => recepciones.value.filter((r) => r.estado === 'pendiente').length);
const totalRecibidos = computed(() => recepciones.value.filter((r) => r.estado === 'recibido').length);
const totalIncompletos = computed(() => recepciones.value.filter((r) => r.estado === 'incompleto').length);
const totalAnuladas = computed(() => recepciones.value.filter((r) => r.estadoRegistro === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Pendientes', valor: totalPendientes.value, icono: 'bi-hourglass-split', clase: 'bg-warning-subtle text-warning-emphasis' },
  { etiqueta: 'Recibidos', valor: totalRecibidos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Incompletos', valor: totalIncompletos.value, icono: 'bi-exclamation-octagon', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Anuladas', valor: totalAnuladas.value, icono: 'bi-slash-circle', clase: 'bg-secondary-subtle text-secondary' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearRecepcionDocumento');
}

function abrirEdicion(recepcion: RecepcionDocumento) {
  errorEdicion.value = null;
  recepcionSeleccionada.value = recepcion;
  abrirModal('modalEditarRecepcionDocumento');
}

async function onGuardarRecepcion(datos: DatosNuevaRecepcion) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/recepcion-documentos', datos);
    refCrearRecepcionDocumento.value?.cerrar();
    await cargarRecepciones();
    refAvisoExito.value?.mostrar('Recepción registrada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar la recepción';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarRecepcion(datos: DatosEdicionRecepcion) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/recepcion-documentos/${datos.id_recepcion}`, {
      estado: datos.estado,
      fecha_recepcion: datos.fecha_recepcion,
    });
    refEditarRecepcionDocumento.value?.cerrar();
    await cargarRecepciones();
    refAvisoExito.value?.mostrar('Recepción actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la recepción';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteDocumentacion = ref<InstanceType<typeof ModalReporteDocumentacion> | null>(null);
const generandoReporteDocumentacion = ref(false);
const errorReporteDocumentacion = ref<string | null>(null);

async function generarReporteDocumentacion(filtros: FiltrosReporteDocumentacion) {
  errorReporteDocumentacion.value = null;
  generandoReporteDocumentacion.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/recepcion-documentos/reportes/periodo', {
      params: {
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        idCiclo: filtros.idCiclo,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `documentacion-alumnos-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteDocumentacion.value?.cerrar();
  } catch (err) {
    errorReporteDocumentacion.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporteDocumentacion.value = false;
  }
}

// Una recepción anulada no se reactiva: si la anulación fue un error se registra una nueva.
function solicitarAnulacion(recepcion: RecepcionDocumento) {
  errorAnulacion.value = null;
  recepcionParaAnular.value = recepcion;
  abrirModal('modalConfirmarAnulacionRecepcion');
}

// El backend exige el motivo y lo guarda en la bitácora junto con la recepción y la fecha.
async function confirmarAnulacion(datos: { motivo: string }) {
  if (!recepcionParaAnular.value) return;

  anulando.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/recepcion-documentos/${recepcionParaAnular.value.id_recepcion}/anular`, {
      motivo: datos.motivo,
    });
    await cargarRecepciones();
    refConfirmarAnulacion.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular la recepción';
  } finally {
    anulando.value = false;
  }
}

// --- Motivo de anulación de la recepción ---
const recepcionSeleccionadaHistorial = ref<RecepcionDocumento | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirHistorialAnulacion(recepcion: RecepcionDocumento) {
  recepcionSeleccionadaHistorial.value = recepcion;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionRecepcionDocumento');

  try {
    const response = await api.get(`/recepcion-documentos/${recepcion.id_recepcion}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err: any) {
    errorHistorialAnulacion.value =
      err.response?.data?.message ?? 'No se pudo cargar el motivo de anulación de esta recepción';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-recepciones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Recepción de Documentos</h1>
        <p class="text-secondary mb-0">Registrar y actualizar el estado de la recepción de documentos por alumno.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('recepcion-de-documentos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por alumno, documento o encargado…" anchoMaximo="320px" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="recibido">Recibido</option>
            <option value="incompleto">Incompleto</option>
          </select>
          <select v-model="filtroRegistro" class="form-select" style="max-width: 180px">
            <option value="">Activos y anulados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Anulados</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('recepcion-de-documentos', 'reporte-documentacion')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteDocumentacion')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('recepcion-de-documentos', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nueva Recepción
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('recepcion-de-documentos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de recepciones de documentos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

      <TablaListado
        :items="recepcionesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="recepciones de documentos"
        :total-sin-filtrar="recepciones.length"
        :total-activos="totalRecibidos"
        :total-inactivos="totalPendientes + totalIncompletos"
        etiqueta-activos="Recibidos"
        etiqueta-inactivos="Por recibir"
      >
        <template #encabezado>
          <tr>
            <th>Alumno</th>
            <th>Encargado</th>
            <th>Documento</th>
            <th>Fecha de Recepción</th>
            <th>Estado</th>
            <th>Registro</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: recepcion }">
          <tr :class="{ 'opacity-50': recepcion.estadoRegistro === 'inactivo' }">
            <td>
              <div class="fw-semibold text-dark">{{ recepcion.nombre }} {{ recepcion.apellido }}</div>
              <div class="small text-secondary">{{ recepcion.id_alumno }}</div>
            </td>
            <td>{{ recepcion.encargado_nombre }} {{ recepcion.encargado_apellido }}</td>
            <td>{{ nombreTipoDocumento(recepcion.id_tipo_documento) }}</td>
            <td>{{ recepcion.fecha_recepcion ? formatearFecha(recepcion.fecha_recepcion) : '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-success-subtle text-success': recepcion.estado === 'recibido',
                  'bg-warning-subtle text-warning-emphasis': recepcion.estado === 'pendiente',
                  'bg-danger-subtle text-danger': recepcion.estado === 'incompleto',
                }"
              >
                {{ recepcion.estado.toUpperCase() }}
              </span>
            </td>
            <td>
              <span
                class="badge rounded-pill"
                :class="recepcion.estadoRegistro === 'activo' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'"
              >
                {{ recepcion.estadoRegistro === 'activo' ? 'ACTIVO' : 'ANULADO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="recepcion.estadoRegistro === 'activo' && permisosService.puede('recepcion-de-documentos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(recepcion)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="recepcion.estadoRegistro === 'activo' && permisosService.puede('recepcion-de-documentos', 'anular')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="solicitarAnulacion(recepcion)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
                <button
                  v-if="recepcion.estadoRegistro === 'inactivo' && permisosService.puede('recepcion-de-documentos', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirHistorialAnulacion(recepcion)"
                >
                  <i class="bi bi-info-circle"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearRecepcionDocumento
      ref="refCrearRecepcionDocumento"
      :catalogo-alumnos="catalogoAlumnos"
      :catalogo-tipos-documento="catalogoTiposDocumento"
      :ciclo-activo="cicloActivo"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarRecepcion"
    />

    <EditarRecepcionDocumento
      ref="refEditarRecepcionDocumento"
      :recepcion="recepcionSeleccionada"
      :nombre-tipo-documento="recepcionSeleccionada ? nombreTipoDocumento(recepcionSeleccionada.id_tipo_documento) : ''"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarRecepcion"
    />

    <ModalAnularConMotivo
      id="modalConfirmarAnulacionRecepcion"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Recepción de Documento"
      texto-anular="Anular Recepción"
      placeholder-motivo="Ej. la recepción se registró por error"
      ayuda-motivo="Queda registro de este motivo y de quién anuló la recepción."
      :guardando="anulando"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacion"
    >
      <p v-if="recepcionParaAnular" class="mb-0">
        ¿Deseas anular la recepción de
        <strong>{{ nombreTipoDocumento(recepcionParaAnular.id_tipo_documento) }}</strong> de
        {{ recepcionParaAnular.nombre }} {{ recepcionParaAnular.apellido }}? Esta acción no se puede deshacer; si
        fue un error, deberás registrar una nueva recepción.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionRecepcionDocumento"
      titulo="Motivo de Anulación de la Recepción"
      :descripcion="recepcionSeleccionadaHistorial ? `${nombreTipoDocumento(recepcionSeleccionadaHistorial.id_tipo_documento)} — ${recepcionSeleccionadaHistorial.nombre} ${recepcionSeleccionadaHistorial.apellido}` : null"
      texto-sin-motivo="Esta recepción no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <ModalReporteDocumentacion
      ref="refModalReporteDocumentacion"
      :ciclos="ciclosReporte"
      :guardando="generandoReporteDocumentacion"
      :error="errorReporteDocumentacion"
      @generar="generarReporteDocumentacion"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-recepciones {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-recepciones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-recepciones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-recepciones .form-control:focus,
.pagina-recepciones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-recepciones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
