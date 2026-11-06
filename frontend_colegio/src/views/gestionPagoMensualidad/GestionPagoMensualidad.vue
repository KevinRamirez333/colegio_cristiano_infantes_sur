<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListadoServidor from '@/components/tablas/TablaListadoServidor.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import ModalMotivoAnulacion from '@/components/modales/ModalMotivoAnulacion.vue';
import type { HistorialAnulacion } from '@/components/modales/tiposModales';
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
  MesPendiente,
  NivelEducativoOpcion,
  PagoMensualidad,
  PagoMensualidadConDetalle,
  PaginaPagosMensualidad,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { NOMBRES_MESES } from '@/utils/meses';
import { crearListadoPaginado } from '@/utils/listadoPaginado';
import {
  descargarBlob,
  extraerNombreArchivo,
  obtenerMensajeErrorDeBlob,
  sanearParteNombreArchivo,
} from '@/utils/descargaBlob';

const MODULO = 'Pago-Mensualidades';

const REGISTROS_POR_PAGINA = 25;

const pagos = ref<PagoMensualidad[]>([]);
const total = ref(0);
const totalActivos = ref(0);
const totalInactivos = ref(0);

const busqueda = ref('');
const filtroEstado = ref('');
const filtroMes = ref('');

const { paginaActual, cargando, error, cargar: cargarPagos, aplicarFiltros, cambiarPagina } = crearListadoPaginado({
  consultar: async (pagina) => {
    const params: Record<string, string | number> = {
      pagina,
      por_pagina: REGISTROS_POR_PAGINA,
    };
    if (busqueda.value.trim()) params.texto = busqueda.value.trim();
    if (filtroEstado.value) params.estado = filtroEstado.value;
    if (filtroMes.value) params.mes = filtroMes.value;

    const response = await api.get<PaginaPagosMensualidad>('/pagos-mensualidades', { params });
    return response.data;
  },
  alRecibir: (pagina) => {
    pagos.value = pagina.pagos;
    total.value = pagina.total;
    totalActivos.value = pagina.totales_por_estado.activo;
    totalInactivos.value = pagina.totales_por_estado.inactivo;
  },
  mensajeError: 'No se pudieron cargar los pagos de mensualidad',
  filtroTexto: () => busqueda.value,
  filtrosInmediatos: () => [filtroEstado.value, filtroMes.value],
});

// Meses del ciclo activo para el filtro por mes (mismo origen que el modal de pago).
const mesesDelCiclo = ref<MesPendiente[]>([]);

async function cargarMesesDelCiclo() {
  try {
    const response = await api.get<MesPendiente[]>('/pagos-mensualidades/meses-del-ciclo');
    mesesDelCiclo.value = response.data;
  } catch {
    // El filtro por mes es opcional: si falla, el listado sigue siendo consultable.
    mesesDelCiclo.value = [];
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
    cargarMesesDelCiclo();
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

// "1,2" -> "Enero, Febrero". El listado ya llega con el pago más reciente primero (el
// backend ordena por fecha y id descendentes), así que aquí no se reordena.
function nombresDeMeses(meses: string | null): string {
  if (!meses) return '—';
  return meses
    .split(',')
    .map((mes) => NOMBRES_MESES[Number(mes) - 1] ?? mes)
    .join(', ');
}

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Pagos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Pagos Anulados', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Pagos', valor: totalActivos.value + totalInactivos.value, icono: 'bi-calendar-check', clase: 'bg-warning-subtle text-warning-emphasis' },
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
    // Vuelve a la primera página: el pago nuevo queda arriba (el listado va del más reciente al más antiguo).
    aplicarFiltros();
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

// Comprobante PDF de un pago activo (un solo pago, no el reporte por rango de fechas).
const idDescargandoComprobante = ref<number | null>(null);

async function descargarComprobante(pago: PagoMensualidad) {
  error.value = '';
  idDescargandoComprobante.value = pago.id_pago_mensualidad;

  try {
    const response = await api.get(`/pagos-mensualidades/${pago.id_pago_mensualidad}/comprobante`, { responseType: 'blob' });
    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `comprobante-mensualidad-${sanearParteNombreArchivo(pago.numero_comprobante)}.pdf`;
    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
  } catch (err) {
    error.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el comprobante');
  } finally {
    idDescargandoComprobante.value = null;
  }
}

const pagoParaAnular = ref<PagoMensualidad | null>(null);
const anulando = ref(false);
const errorAnulacion = ref<string | null>(null);
const refAnularPago = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);

function solicitarAnulacion(pago: PagoMensualidad) {
  errorAnulacion.value = null;
  pagoParaAnular.value = pago;
  abrirModal('modalAnularPagoMensualidad');
}

// El backend exige el motivo y lo guarda en la bitácora junto con el usuario y la fecha
// (el servidor sella la fecha). Al anular, los meses del pago vuelven a quedar pendientes.
async function confirmarAnulacion(datos: { motivo: string }) {
  if (!pagoParaAnular.value) return;

  anulando.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/pagos-mensualidades/${pagoParaAnular.value.id_pago_mensualidad}/anular`, {
      motivo: datos.motivo,
    });
    await cargarPagos();
    refAvisoExito.value?.mostrar('Pago anulado correctamente');
    refAnularPago.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular el pago';
  } finally {
    anulando.value = false;
  }
}

// --- Motivo de anulación del pago ---
const pagoSeleccionadoMotivo = ref<PagoMensualidad | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirMotivoAnulacion(pago: PagoMensualidad) {
  pagoSeleccionadoMotivo.value = pago;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalMotivoAnulacionPagoMensualidad');

  try {
    const response = await api.get(`/pagos-mensualidades/${pago.id_pago_mensualidad}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de este pago';
  } finally {
    cargandoHistorialAnulacion.value = false;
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

      <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
        <div v-if="permisosService.puede(MODULO, 'ver')" class="d-flex flex-column gap-2">
          <div class="d-flex gap-2">
            <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por encargado, alumno o comprobante…" />
            <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
              <option value="">Todos los estados</option>
              <option value="activo">Activos</option>
              <option value="inactivo">Anulados</option>
            </select>
          </div>
          <select v-model="filtroMes" class="form-select" style="max-width: 200px">
            <option value="">Todos los meses</option>
            <option v-for="m in mesesDelCiclo" :key="`${m.mes}-${m.anio}`" :value="m.mes">
              {{ NOMBRES_MESES[m.mes - 1] }} {{ m.anio }}
            </option>
          </select>
        </div>
        <div class="d-flex flex-wrap gap-2">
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

      <TablaListadoServidor
        :items="pagos"
        :cargando="cargando"
        :cantidad-columnas="8"
        nombre-entidad-plural="pagos"
        :total="total"
        :pagina-actual="paginaActual"
        :por-pagina="REGISTROS_POR_PAGINA"
        @cambiar-pagina="cambiarPagina"
      >
        <template #encabezado>
          <tr>
            <th class="text-center">No. Comprobante</th>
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
            <td class="text-center">{{ pago.numero_comprobante }}</td>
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
                  v-if="pago.estado === 'activo' && permisosService.puede(MODULO, 'Comprobante-Pago')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Descargar comprobante"
                  :disabled="idDescargandoComprobante === pago.id_pago_mensualidad"
                  @click="descargarComprobante(pago)"
                >
                  <i class="bi bi-file-earmark-pdf"></i>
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
                <button
                  v-if="pago.estado === 'inactivo' && permisosService.puede(MODULO, 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirMotivoAnulacion(pago)"
                >
                  <i class="bi bi-clock-history"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListadoServidor>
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

    <ModalAnularConMotivo
      id="modalAnularPagoMensualidad"
      ref="refAnularPago"
      titulo="Anular Pago de Mensualidad"
      texto-anular="Anular Pago"
      placeholder-motivo="Ej. el comprobante se registró con un monto equivocado"
      ayuda-motivo="Queda registro de este motivo y de quién anuló el pago."
      :guardando="anulando"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacion"
    >
      <p v-if="pagoParaAnular" class="mb-0">
        ¿Deseas anular el pago de <strong>{{ pagoParaAnular.encargado }}</strong> por
        <strong>Q{{ Number(pagoParaAnular.total).toFixed(2) }}</strong>
        (comprobante {{ pagoParaAnular.numero_comprobante }})? Esta acción no se puede deshacer. Los meses
        de este pago volverán a quedar pendientes de cobro.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalMotivoAnulacionPagoMensualidad"
      titulo="Motivo de Anulación del Pago"
      :descripcion="pagoSeleccionadoMotivo ? `${pagoSeleccionadoMotivo.encargado} · Comprobante ${pagoSeleccionadoMotivo.numero_comprobante}` : null"
      texto-sin-motivo="Este pago no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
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
