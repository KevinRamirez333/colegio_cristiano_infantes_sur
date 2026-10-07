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
import CrearPagoMensualidad from './CrearPagoMensualidad.vue';
import DetallePagoMensualidad from './DetallePagoMensualidad.vue';
import ModalReporteIngresoMensualidad from './ModalReporteIngresoMensualidad.vue';
import type {
  AlumnoOpcion,
  CicloOpcion,
  DatosNuevoPagoMensualidad,
  EncargadoOpcion,
  FiltrosReportePagoMensualidad,
  GradoCatalogo,
  InscripcionActivaOpcion,
  NivelEducativoOpcion,
  PagoMensualidad,
  PagoMensualidadConDetalle,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { NOMBRES_MESES } from '@/utils/meses';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const MODULO = 'Pago-Mensualidades';

const pagos = ref<PagoMensualidad[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPagos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/pagos-mensualidades');
    pagos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los pagos de mensualidad';
  } finally {
    cargando.value = false;
  }
}

// Catálogos para el modal de creación. Si fallan, ese modal queda con listas
// vacías pero el resto de la pantalla (listado, ver detalle, anular) sigue
// funcionando con normalidad.
const encargados = ref<EncargadoOpcion[]>([]);
const alumnos = ref<AlumnoOpcion[]>([]);
const inscripciones = ref<InscripcionActivaOpcion[]>([]);
const grados = ref<GradoCatalogo[]>([]);
const niveles = ref<NivelEducativoOpcion[]>([]);

async function cargarEncargados() {
  try {
    const response = await api.get('/encargados/selector');
    encargados.value = response.data;
  } catch {
    encargados.value = [];
  }
}

// Para el modo "buscar por alumno" del modal de creación.
async function cargarAlumnos() {
  try {
    const response = await api.get('/alumnos/selector');
    alumnos.value = response.data;
  } catch {
    alumnos.value = [];
  }
}

// GET /inscripciones ya solo trae las del ciclo activo: es lo único que permite
// resolver id_inscripcion + id_grado a partir de un id_alumno.
async function cargarInscripciones() {
  try {
    const response = await api.get('/inscripciones');
    inscripciones.value = response.data.filter((i: any) => i.estado === 'activo');
  } catch {
    inscripciones.value = [];
  }
}

async function cargarGrados() {
  try {
    const response = await api.get('/grados/selector');
    grados.value = response.data;
  } catch {
    grados.value = [];
  }
}

async function cargarNiveles() {
  try {
    const response = await api.get('/niveles-educativos');
    niveles.value = response.data;
  } catch {
    niveles.value = [];
  }
}

// Se cargan TODOS los ciclos (activos y cerrados): el reporte de ingresos debe
// poder consultar también ciclos anteriores.
const ciclosReporte = ref<CicloOpcion[]>([]);

async function cargarCiclosReporte() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclosReporte.value = response.data;
  } catch {
    ciclosReporte.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'ver')) {
    cargarPagos();
  }
  if (permisosService.puede(MODULO, 'crear')) {
    cargarEncargados();
    cargarAlumnos();
    cargarInscripciones();
    cargarGrados();
    cargarNiveles();
  }
  if (permisosService.puede(MODULO, 'Reporte-Ingresos')) {
    cargarCiclosReporte();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');

// "1,2" -> "Enero, Febrero". El listado ya llega con el pago más reciente primero (el
// backend ordena por fecha y id descendentes), así que aquí no se reordena.
function nombresDeMeses(meses: string | null): string {
  if (!meses) return '—';
  return meses
    .split(',')
    .map((mes) => NOMBRES_MESES[Number(mes) - 1] ?? mes)
    .join(', ');
}

const pagosFiltrados = computed(() =>
  pagos.value.filter((p) => {
    const texto = `${p.encargado} ${p.alumnos ?? ''} ${nombresDeMeses(p.meses)}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || p.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => pagos.value.filter((p) => p.estado === 'activo').length);
const totalInactivos = computed(() => pagos.value.filter((p) => p.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Pagos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Pagos Anulados', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Pagos', valor: pagos.value.length, icono: 'bi-calendar-check', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

const refCrearPagoMensualidad = ref<InstanceType<typeof CrearPagoMensualidad> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

async function onGuardarPago(datos: DatosNuevoPagoMensualidad) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/pagos-mensualidades', datos);
    refCrearPagoMensualidad.value?.cerrar();
    await cargarPagos();
    refAvisoExito.value?.mostrar('Pago de mensualidad registrado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar el pago';
  } finally {
    guardandoCreacion.value = false;
  }
}

const refModalReporteIngresoMensualidad = ref<InstanceType<typeof ModalReporteIngresoMensualidad> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteMensualidad(filtros: FiltrosReportePagoMensualidad) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-mensualidades/reportes/ingresos', {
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
      `reporte-mensualidades-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteIngresoMensualidad.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const pagoDetalle = ref<PagoMensualidadConDetalle | null>(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref<string | null>(null);

async function verDetalle(pago: PagoMensualidad) {
  errorDetalle.value = null;
  pagoDetalle.value = null;
  cargandoDetalle.value = true;
  abrirModal('modalDetallePagoMensualidad');

  try {
    const response = await api.get(`/pagos-mensualidades/${pago.id_pago_mensualidad}`);
    pagoDetalle.value = response.data;
  } catch (err) {
    errorDetalle.value = 'No se pudo cargar el detalle del pago';
  } finally {
    cargandoDetalle.value = false;
  }
}

const pagoParaAnular = ref<PagoMensualidad | null>(null);
const anulando = ref(false);
const refConfirmarAnulacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);

function solicitarAnulacion(pago: PagoMensualidad) {
  pagoParaAnular.value = pago;
  abrirModal('modalConfirmarAnulacionPagoMensualidad');
}

async function confirmarAnulacion() {
  if (!pagoParaAnular.value) return;

  anulando.value = true;
  error.value = '';
  try {
    await api.patch(`/pagos-mensualidades/${pagoParaAnular.value.id_pago_mensualidad}/anular`);
    await cargarPagos();
    refAvisoExito.value?.mostrar('Pago anulado correctamente');
    refConfirmarAnulacion.value?.cerrar();
  } catch (err) {
    error.value = 'No se pudo anular el pago';
  } finally {
    anulando.value = false;
  }
}
</script>

<template>
  <div class="pagina-pago-mensualidad min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Pago de Mensualidades</h1>
        <p class="text-secondary mb-0">Registrar y anular los pagos de mensualidad realizados por los encargados.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede(MODULO, 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por encargado o alumno…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Anulados</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede(MODULO, 'Reporte-Ingresos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteIngresoMensualidad')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Mensualidades
          </button>
          <button
            v-if="permisosService.puede(MODULO, 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearPagoMensualidad')"
          >
            <i class="bi bi-plus-lg me-1"></i>Registrar Pago
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de pagos de mensualidad.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="pagosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="8"
        nombre-entidad-plural="pagos"
        :total-sin-filtrar="pagos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
        etiqueta-inactivos="Anulados"
      >
        <template #encabezado>
          <tr>
            <th>No. Comprobante</th>
            <th>Fecha</th>
            <th>Mes pagado</th>
            <th>Encargado</th>
            <th>Alumnos</th>
            <th class="text-end">Total</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: pago }">
          <tr>
            <td>{{ pago.numero_comprobante }}</td>
            <td>{{ formatearFecha(pago.fecha) }}</td>
            <td>{{ nombresDeMeses(pago.meses) }}</td>
            <td class="fw-semibold text-dark">{{ pago.encargado }}</td>
            <td>{{ pago.alumnos || '—' }}</td>
            <td class="text-end">Q{{ Number(pago.total).toFixed(2) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="pago.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ pago.estado === 'activo' ? 'ACTIVO' : 'ANULADO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede(MODULO, 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver detalle"
                  @click="verDetalle(pago)"
                >
                  <i class="bi bi-eye"></i>
                </button>
                <button
                  v-if="pago.estado === 'activo' && permisosService.puede(MODULO, 'anular')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="solicitarAnulacion(pago)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearPagoMensualidad
      ref="refCrearPagoMensualidad"
      :encargados="encargados"
      :alumnos="alumnos"
      :inscripciones="inscripciones"
      :grados="grados"
      :niveles="niveles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPago"
    />

    <DetallePagoMensualidad :pago="pagoDetalle" :cargando="cargandoDetalle" :error="errorDetalle" />

    <ModalReporteIngresoMensualidad
      ref="refModalReporteIngresoMensualidad"
      :ciclos="ciclosReporte"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteMensualidad"
    />

    <ModalConfirmacion
      id="modalConfirmarAnulacionPagoMensualidad"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Pago de Mensualidad"
      :mensaje="`¿Deseas anular el pago de &quot;${pagoParaAnular?.encargado ?? ''}&quot; por Q${Number(pagoParaAnular?.total ?? 0).toFixed(2)}? Esta acción no se puede deshacer.`"
      texto-confirmar="Anular Pago"
      texto-confirmando="Anulando…"
      variante="peligro"
      :confirmando="anulando"
      @confirmar="confirmarAnulacion"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-pago-mensualidad {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-pago-mensualidad .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-mensualidad .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-mensualidad .form-control:focus,
.pagina-pago-mensualidad .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-pago-mensualidad thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
