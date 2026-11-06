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
import ModalMotivoAnulacion from '@/components/modales/ModalMotivoAnulacion.vue';
import type { HistorialAnulacion } from '@/components/modales/tiposModales';
import CrearPagoUniforme from './CrearPagoUniforme.vue';
import DetallePagoUniforme from './DetallePagoUniforme.vue';
import ModalReporteIngresoUniforme from './ModalReporteIngresoUniforme.vue';
import type {
  CicloOpcion,
  DatosNuevoPagoUniforme,
  EncargadoOpcion,
  FiltrosReportePagoUniforme,
  PagoUniforme,
  PagoUniformeConDetalle,
  UniformeCatalogo,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import {
  descargarBlob,
  extraerNombreArchivo,
  obtenerMensajeErrorDeBlob,
} from '@/utils/descargaBlob';

const MODULO = 'Pago-Uniformes';

const pagos = ref<PagoUniforme[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPagos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/pagos-uniformes');
    pagos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los pagos de uniformes';
  } finally {
    cargando.value = false;
  }
}

// Catálogos para el modal de creación. Si fallan, ese modal queda con listas
// vacías pero el resto de la pantalla (listado, ver detalle, anular) sigue
// funcionando con normalidad.
const encargados = ref<EncargadoOpcion[]>([]);
const catalogoUniformes = ref<UniformeCatalogo[]>([]);

async function cargarEncargados() {
  try {
    const response = await api.get('/encargados/selector');
    encargados.value = response.data;
  } catch {
    encargados.value = [];
  }
}

async function cargarCatalogoUniformes() {
  try {
    const response = await api.get('/existencias-uniformes');
    catalogoUniformes.value = response.data;
  } catch {
    catalogoUniformes.value = [];
  }
}

// A diferencia de otros módulos, aquí se cargan TODOS los ciclos (activos y
// cerrados) sin filtrar: el reporte de ingresos debe poder consultar también
// ciclos anteriores, no solo el activo.
const ciclos = ref<CicloOpcion[]>([]);

async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch {
    ciclos.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'ver')) {
    cargarPagos();
  }
  if (permisosService.puede(MODULO, 'crear')) {
    cargarEncargados();
    cargarCatalogoUniformes();
  }
  if (permisosService.puede(MODULO, 'Reporte-Ingresos')) {
    cargarCiclos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');

const pagosFiltrados = computed(() =>
  pagos.value.filter((p) => {
    const texto = `${p.encargado} ${p.alumnos ?? ''}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || p.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => pagos.value.filter((p) => p.estado === 'activo').length);
const totalInactivos = computed(() => pagos.value.filter((p) => p.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  {
    etiqueta: 'Pagos Activos',
    valor: totalActivos.value,
    icono: 'bi-check-circle',
    clase: 'bg-success-subtle text-success',
  },
  {
    etiqueta: 'Pagos Anulados',
    valor: totalInactivos.value,
    icono: 'bi-slash-circle',
    clase: 'bg-danger-subtle text-danger',
  },
  {
    etiqueta: 'Total de Pagos',
    valor: pagos.value.length,
    icono: 'bi-bag',
    clase: 'bg-warning-subtle text-warning-emphasis',
  },
]);

const refCrearPagoUniforme = ref<InstanceType<typeof CrearPagoUniforme> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

async function onGuardarPago(datos: DatosNuevoPagoUniforme) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/pagos-uniformes', datos);
    refCrearPagoUniforme.value?.cerrar();
    await Promise.all([cargarPagos(), cargarCatalogoUniformes()]);
    refAvisoExito.value?.mostrar('Pago de uniformes registrado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar el pago';
  } finally {
    guardandoCreacion.value = false;
  }
}

const refModalReporteIngresoUniforme = ref<InstanceType<typeof ModalReporteIngresoUniforme> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteUniformes(filtros: FiltrosReportePagoUniforme) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-uniformes/reportes/ingresos', {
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
      `reporte-uniformes-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteIngresoUniforme.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const pagoDetalle = ref<PagoUniformeConDetalle | null>(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref<string | null>(null);

async function verDetalle(pago: PagoUniforme) {
  errorDetalle.value = null;
  pagoDetalle.value = null;
  cargandoDetalle.value = true;
  abrirModal('modalDetallePagoUniforme');

  try {
    const response = await api.get(`/pagos-uniformes/${pago.id_pago}`);
    pagoDetalle.value = response.data;
  } catch (err) {
    errorDetalle.value = 'No se pudo cargar el detalle del pago';
  } finally {
    cargandoDetalle.value = false;
  }
}

// Comprobante PDF de un pago activo (un solo pago, no el reporte por rango de fechas).
const idDescargandoComprobante = ref<number | null>(null);

async function descargarComprobante(pago: PagoUniforme) {
  error.value = '';
  idDescargandoComprobante.value = pago.id_pago;

  try {
    const response = await api.get(`/pagos-uniformes/${pago.id_pago}/comprobante`, { responseType: 'blob' });
    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `comprobante-uniformes-${pago.id_pago}.pdf`;
    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
  } catch (err) {
    error.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el comprobante');
  } finally {
    idDescargandoComprobante.value = null;
  }
}

const pagoParaAnular = ref<PagoUniforme | null>(null);
const anulando = ref(false);
const errorAnulacion = ref<string | null>(null);
const refAnularPago = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);

function solicitarAnulacion(pago: PagoUniforme) {
  errorAnulacion.value = null;
  pagoParaAnular.value = pago;
  abrirModal('modalAnularPagoUniforme');
}

// El backend exige el motivo y lo guarda en la bitácora junto con el usuario y la fecha
// (el servidor sella la fecha). Al anular, las existencias de los uniformes se restauran.
async function confirmarAnulacion(datos: { motivo: string }) {
  if (!pagoParaAnular.value) return;

  anulando.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/pagos-uniformes/${pagoParaAnular.value.id_pago}/anular`, { motivo: datos.motivo });
    await Promise.all([cargarPagos(), cargarCatalogoUniformes()]);
    refAvisoExito.value?.mostrar('Pago anulado correctamente');
    refAnularPago.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular el pago';
  } finally {
    anulando.value = false;
  }
}

// --- Motivo de anulación del pago ---
const pagoSeleccionadoMotivo = ref<PagoUniforme | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirMotivoAnulacion(pago: PagoUniforme) {
  pagoSeleccionadoMotivo.value = pago;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalMotivoAnulacionPagoUniforme');

  try {
    const response = await api.get(`/pagos-uniformes/${pago.id_pago}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de este pago';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-pago-uniformes min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Pago de Uniformes</h1>
        <p class="text-secondary mb-0">
          Registrar y anular los pagos de uniformes realizados por los encargados.
        </p>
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
            @click="abrirModal('modalReporteIngresoUniforme')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Uniformes
          </button>
          <button
            v-if="permisosService.puede(MODULO, 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearPagoUniforme')"
          >
            <i class="bi bi-plus-lg me-1"></i>Registrar Pago
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de pagos de uniformes.
      </div>

      <template v-else>
        <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

        <TablaListado
          :items="pagosFiltrados"
          :cargando="cargando"
          :cantidad-columnas="5"
          nombre-entidad-plural="pagos"
          :total-sin-filtrar="pagos.length"
          :total-activos="totalActivos"
          :total-inactivos="totalInactivos"
          etiqueta-inactivos="Anulados"
        >
          <template #encabezado>
            <tr>
              <th class="text-center">No. Comprobante</th>
              <th>Fecha</th>
              <th>Encargado</th>
              <th>Alumnos</th>
              <th class="text-end">Total</th>
              <th>Estado</th>
              <th class="text-center">Acciones</th>
            </tr>
          </template>
          <template #fila="{ item: pago }">
            <tr>
              <td class="text-center">{{ pago.id_pago }}</td>
              <td>{{ formatearFecha(pago.fecha) }}</td>
              <td class="fw-semibold text-dark">{{ pago.encargado }}</td>
              <td>{{ pago.alumnos || '—' }}</td>
              <td class="text-end">Q{{ Number(pago.total).toFixed(2) }}</td>
              <td>
                <span
                  class="badge rounded-pill"
                  :class="
                    pago.estado === 'activo'
                      ? 'bg-success-subtle text-success'
                      : 'bg-danger-subtle text-danger'
                  "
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
                    :disabled="idDescargandoComprobante === pago.id_pago"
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
        </TablaListado>
      </template>
    </div>

    <CrearPagoUniforme
      ref="refCrearPagoUniforme"
      :encargados="encargados"
      :catalogo-uniformes="catalogoUniformes"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPago"
    />

    <DetallePagoUniforme :pago="pagoDetalle" :cargando="cargandoDetalle" :error="errorDetalle" />

    <ModalReporteIngresoUniforme
      ref="refModalReporteIngresoUniforme"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteUniformes"
    />

    <ModalAnularConMotivo
      id="modalAnularPagoUniforme"
      ref="refAnularPago"
      titulo="Anular Pago de Uniformes"
      texto-anular="Anular Pago"
      placeholder-motivo="Ej. el pago se registró con un monto equivocado"
      ayuda-motivo="Queda registro de este motivo y de quién anuló el pago."
      :guardando="anulando"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacion"
    >
      <p v-if="pagoParaAnular" class="mb-0">
        ¿Deseas anular el pago de <strong>{{ pagoParaAnular.encargado }}</strong> por
        <strong>Q{{ Number(pagoParaAnular.total).toFixed(2) }}</strong>? Las existencias de los uniformes de este
        pago se restaurarán y esta acción no se puede deshacer.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalMotivoAnulacionPagoUniforme"
      titulo="Motivo de Anulación del Pago"
      :descripcion="pagoSeleccionadoMotivo ? `${pagoSeleccionadoMotivo.encargado} · Q${Number(pagoSeleccionadoMotivo.total).toFixed(2)}` : null"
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
.pagina-pago-uniformes {
  font-family:
    'Source Sans 3',
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-pago-uniformes .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-uniformes .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-uniformes .form-control:focus,
.pagina-pago-uniformes .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-pago-uniformes thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
