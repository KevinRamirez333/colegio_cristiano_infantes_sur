<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import sesionService from '@/services/sesion.service';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import CrearEntregaDocumento from './CrearEntregaDocumento.vue';
import EditarEntregaDocumento from './EditarEntregaDocumento.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import ModalMotivoAnulacion from '@/components/modales/ModalMotivoAnulacion.vue';
import type { HistorialAnulacion } from '@/components/modales/tiposModales';
import ModalReporteEntrega from '@/views/gestionReportes/reportesAcademicos/reportesEntregaDocumentos/ModalReporteEntrega.vue';
import type { TipoDocumento } from '@/views/gestionTiposDocumento/tipos';
import type {
  CicloOpcionReporte,
  FiltrosReporteEntrega,
} from '@/views/gestionReportes/reportesAcademicos/reportesEntregaDocumentos/tipos';
import { formatearFecha } from '@/utils/formatearFecha';
import type {
  AlumnoDisponible,
  CicloEscolarActivo,
  DatosEdicionEntrega,
  DatosNuevaEntrega,
  EmpleadoDisponible,
  EncargadoDisponible,
  EntregaDocumento,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const entregas = ref<EntregaDocumento[]>([]);
const catalogoAlumnos = ref<AlumnoDisponible[]>([]);
const catalogoTiposDocumento = ref<TipoDocumento[]>([]);
const catalogoEmpleados = ref<EmpleadoDisponible[]>([]);
const catalogoEncargados = ref<EncargadoDisponible[]>([]);
const cicloActivo = ref<CicloEscolarActivo | null>(null);
const cargando = ref(false);
const error = ref('');

async function cargarEntregas() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/entrega-documentos');
    entregas.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las entregas de documentos';
  } finally {
    cargando.value = false;
  }
}

async function cargarCatalogoAlumnos() {
  try {
    const response = await api.get('/alumnos/selector');
    catalogoAlumnos.value = response.data;
  } catch (err) {
    // El catálogo solo alimenta el buscador de CrearEntregaDocumento; si falla, el
    // listado de entregas (lo importante de esta pantalla) igual se ve.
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

// Solo alimenta el modal de creación (nombre del empleado de la sesión, que siempre
// está activo); el listado ya trae nombre_empleado/apellido_empleado directamente.
async function cargarCatalogoEmpleados() {
  try {
    const response = await api.get('/empleados/selector');
    catalogoEmpleados.value = response.data;
  } catch (err) {
    catalogoEmpleados.value = [];
  }
}

async function cargarCatalogoEncargados() {
  try {
    const response = await api.get('/encargados');
    catalogoEncargados.value = response.data;
  } catch (err) {
    catalogoEncargados.value = [];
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

// El empleado que entrega siempre es el de la sesión (no se elige, ver
// CrearEntregaDocumento.vue). Aquí solo se resuelve su nombre para mostrarlo.
const idEmpleadoSesion = computed(() => sesionService.obtenerDatosSesion()?.id_empleado ?? null);
const nombreEmpleadoSesion = computed(() => {
  const empleado = catalogoEmpleados.value.find((e) => e.id_empleado === idEmpleadoSesion.value);
  return empleado ? `${empleado.nombre} ${empleado.apellido}` : '';
});

// Catálogo propio del reporte: a diferencia de cicloActivo (usado al crear una
// entrega), el reporte debe poder consultar también un ciclo ya cerrado.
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
  if (permisosService.puede('entrega-documentos', 'ver')) {
    cargarEntregas();
  }
  cargarCatalogoTiposDocumento();
  cargarCatalogoEncargados();
  if (permisosService.puede('entrega-documentos', 'crear')) {
    // El listado resuelve "Entregado Por" directamente del JOIN que manda el backend;
    // catalogoEmpleados solo hace falta aquí, para el nombre del empleado de la sesión
    // en el modal de creación.
    cargarCatalogoEmpleados();
    cargarCatalogoAlumnos();
    cargarCicloActivo();
  }
  if (permisosService.puede('entrega-documentos', 'reporte-entrega')) {
    cargarCiclosReporte();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const filtroRegistro = ref('');
const entregaSeleccionada = ref<EntregaDocumento | null>(null);
const refCrearEntregaDocumento = ref<InstanceType<typeof CrearEntregaDocumento> | null>(null);
const refEditarEntregaDocumento = ref<InstanceType<typeof EditarEntregaDocumento> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const entregaParaAnular = ref<EntregaDocumento | null>(null);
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

function nombreEncargado(id_encargado: number): string {
  const encargado = catalogoEncargados.value.find((e) => e.id_encargado === id_encargado);
  return encargado ? `${encargado.nombre} ${encargado.apellido}` : `Encargado #${id_encargado}`;
}

// El listado de entregas ya trae nombre_empleado/apellido_empleado (JOIN en el backend),
// así que solo se concatenan; no hace falta buscarlo en ningún catálogo.
function nombreEmpleado(nombre: string, apellido: string): string {
  return `${nombre} ${apellido}`;
}

const entregasFiltradas = computed(() =>
  entregas.value.filter((e) => {
    const texto = busqueda.value.toLowerCase();
    const coincideTexto =
      !texto ||
      e.nombre.toLowerCase().includes(texto) ||
      e.apellido.toLowerCase().includes(texto) ||
      nombreTipoDocumento(e.id_tipo_documento).toLowerCase().includes(texto) ||
      nombreEncargado(e.id_encargado).toLowerCase().includes(texto) ||
      nombreEmpleado(e.nombre_empleado, e.apellido_empleado).toLowerCase().includes(texto);
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    const coincideRegistro = !filtroRegistro.value || e.estadoRegistro === filtroRegistro.value;
    return coincideTexto && coincideEstado && coincideRegistro;
  }),
);

const totalPendientes = computed(() => entregas.value.filter((e) => e.estado === 'pendiente').length);
const totalEntregados = computed(() => entregas.value.filter((e) => e.estado === 'entregado').length);
const totalIncompletos = computed(() => entregas.value.filter((e) => e.estado === 'incompleto').length);
const totalAnuladas = computed(() => entregas.value.filter((e) => e.estadoRegistro === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Pendientes', valor: totalPendientes.value, icono: 'bi-hourglass-split', clase: 'bg-warning-subtle text-warning-emphasis' },
  { etiqueta: 'Entregados', valor: totalEntregados.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Incompletos', valor: totalIncompletos.value, icono: 'bi-exclamation-octagon', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Anuladas', valor: totalAnuladas.value, icono: 'bi-slash-circle', clase: 'bg-secondary-subtle text-secondary' },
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
    await api.post('/entrega-documentos', datos);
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
    await api.patch(`/entrega-documentos/${datos.id_entrega}`, {
      estado: datos.estado,
      fecha_entrega: datos.fecha_entrega,
    });
    refEditarEntregaDocumento.value?.cerrar();
    await cargarEntregas();
    refAvisoExito.value?.mostrar('Entrega actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la entrega';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteEntrega = ref<InstanceType<typeof ModalReporteEntrega> | null>(null);
const generandoReporteEntrega = ref(false);
const errorReporteEntrega = ref<string | null>(null);

async function generarReporteEntrega(filtros: FiltrosReporteEntrega) {
  errorReporteEntrega.value = null;
  generandoReporteEntrega.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/entrega-documentos/reportes/periodo', {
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
      `entrega-documentacion-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteEntrega.value?.cerrar();
  } catch (err) {
    errorReporteEntrega.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporteEntrega.value = false;
  }
}

// Una entrega anulada no se reactiva: si la anulación fue un error se registra una nueva.
function solicitarAnulacion(entrega: EntregaDocumento) {
  errorAnulacion.value = null;
  entregaParaAnular.value = entrega;
  abrirModal('modalConfirmarAnulacionEntrega');
}

// El backend exige el motivo y lo guarda en la bitácora junto con la entrega y la fecha.
async function confirmarAnulacion(datos: { motivo: string }) {
  if (!entregaParaAnular.value) return;

  anulando.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/entrega-documentos/${entregaParaAnular.value.id_entrega}/anular`, {
      motivo: datos.motivo,
    });
    await cargarEntregas();
    refConfirmarAnulacion.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular la entrega';
  } finally {
    anulando.value = false;
  }
}

// --- Motivo de anulación de la entrega ---
const entregaSeleccionadaHistorial = ref<EntregaDocumento | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirHistorialAnulacion(entrega: EntregaDocumento) {
  entregaSeleccionadaHistorial.value = entrega;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionEntrega');

  try {
    const response = await api.get(`/entrega-documentos/${entrega.id_entrega}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err: any) {
    errorHistorialAnulacion.value =
      err.response?.data?.message ?? 'No se pudo cargar el motivo de anulación de esta entrega';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-entregas min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Entrega de Documentos</h1>
        <p class="text-secondary mb-0">Registrar y actualizar el estado de la entrega de documentos por alumno.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('entrega-documentos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por alumno, documento o encargado…" anchoMaximo="320px" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="entregado">Entregado</option>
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
            v-if="permisosService.puede('entrega-documentos', 'reporte-entrega')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteEntrega')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('entrega-documentos', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nueva Entrega
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('entrega-documentos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de entregas de documentos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

      <TablaListado
        :items="entregasFiltradas"
        :cargando="cargando"
        :cantidad-columnas="8"
        nombre-entidad-plural="entregas de documentos"
        :total-sin-filtrar="entregas.length"
        :total-activos="totalEntregados"
        :total-inactivos="totalPendientes + totalIncompletos"
        etiqueta-activos="Entregados"
        etiqueta-inactivos="Por entregar"
      >
        <template #encabezado>
          <tr>
            <th>Entregado Por</th>
            <th>Alumno</th>
            <th>Encargado</th>
            <th>Documento</th>
            <th>Fecha de Entrega</th>
            <th>Estado</th>
            <th>Registro</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: entrega }">
          <tr :class="{ 'opacity-50': entrega.estadoRegistro === 'inactivo' }">
            <td>{{ nombreEmpleado(entrega.nombre_empleado, entrega.apellido_empleado) }}</td>
            <td>
              <div class="fw-semibold text-dark">{{ entrega.nombre }} {{ entrega.apellido }}</div>
              <div class="small text-secondary">{{ entrega.id_alumno }}</div>
            </td>
            <td>{{ nombreEncargado(entrega.id_encargado) }}</td>
            <td>{{ nombreTipoDocumento(entrega.id_tipo_documento) }}</td>
            <td>{{ entrega.fecha_entrega ? formatearFecha(entrega.fecha_entrega) : '—' }}</td>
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
            <td>
              <span
                class="badge rounded-pill"
                :class="entrega.estadoRegistro === 'activo' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'"
              >
                {{ entrega.estadoRegistro === 'activo' ? 'ACTIVO' : 'ANULADO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="entrega.estadoRegistro === 'activo' && permisosService.puede('entrega-documentos', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(entrega)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="entrega.estadoRegistro === 'activo' && permisosService.puede('entrega-documentos', 'anular')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="solicitarAnulacion(entrega)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
                <button
                  v-if="entrega.estadoRegistro === 'inactivo' && permisosService.puede('entrega-documentos', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirHistorialAnulacion(entrega)"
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

    <CrearEntregaDocumento
      ref="refCrearEntregaDocumento"
      :catalogo-alumnos="catalogoAlumnos"
      :catalogo-tipos-documento="catalogoTiposDocumento"
      :ciclo-activo="cicloActivo"
      :id-empleado-sesion="idEmpleadoSesion"
      :nombre-empleado-sesion="nombreEmpleadoSesion"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEntrega"
    />

    <EditarEntregaDocumento
      ref="refEditarEntregaDocumento"
      :entrega="entregaSeleccionada"
      :nombre-tipo-documento="entregaSeleccionada ? nombreTipoDocumento(entregaSeleccionada.id_tipo_documento) : ''"
      :nombre-encargado="entregaSeleccionada ? nombreEncargado(entregaSeleccionada.id_encargado) : ''"
      :nombre-empleado="entregaSeleccionada ? nombreEmpleado(entregaSeleccionada.nombre_empleado, entregaSeleccionada.apellido_empleado) : ''"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarEntrega"
    />

    <ModalAnularConMotivo
      id="modalConfirmarAnulacionEntrega"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Entrega de Documento"
      texto-anular="Anular Entrega"
      placeholder-motivo="Ej. la entrega se registró por error"
      ayuda-motivo="Queda registro de este motivo y de quién anuló la entrega."
      :guardando="anulando"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacion"
    >
      <p v-if="entregaParaAnular" class="mb-0">
        ¿Deseas anular la entrega de
        <strong>{{ nombreTipoDocumento(entregaParaAnular.id_tipo_documento) }}</strong> a
        {{ entregaParaAnular.nombre }} {{ entregaParaAnular.apellido }}? Esta acción no se puede deshacer; si fue
        un error, deberás registrar una nueva entrega.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionEntrega"
      titulo="Motivo de Anulación de la Entrega"
      :descripcion="entregaSeleccionadaHistorial ? `${nombreTipoDocumento(entregaSeleccionadaHistorial.id_tipo_documento)} — ${entregaSeleccionadaHistorial.nombre} ${entregaSeleccionadaHistorial.apellido}` : null"
      texto-sin-motivo="Esta entrega no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <ModalReporteEntrega
      ref="refModalReporteEntrega"
      :ciclos="ciclosReporte"
      :guardando="generandoReporteEntrega"
      :error="errorReporteEntrega"
      @generar="generarReporteEntrega"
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
