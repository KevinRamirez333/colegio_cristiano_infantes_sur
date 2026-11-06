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
import CrearPagoActividad from './CrearPagoActividad.vue';
import DetallePagoActividad from './DetallePagoActividad.vue';
import ModalReporteIngresoActividad from './ModalReporteIngresoActividad.vue';
import type {
  ActividadCatalogo,
  CicloOpcion,
  DatosNuevoPagoActividad,
  EncargadoOpcion,
  FiltrosReportePagoActividad,
  PagoActividad,
  PagoActividadConDetalle,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const MODULO = 'Pago-Actividades';

const pagos = ref<PagoActividad[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPagos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/pagos-actividades');
    pagos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los pagos de actividades';
  } finally {
    cargando.value = false;
  }
}

// Catálogos para el modal de creación. Si fallan, ese modal queda con listas
// vacías pero el resto de la pantalla (listado, ver detalle, anular) sigue
// funcionando con normalidad.
const encargados = ref<EncargadoOpcion[]>([]);
const catalogoActividades = ref<ActividadCatalogo[]>([]);

async function cargarEncargados() {
  try {
    const response = await api.get('/encargados/selector');
    encargados.value = response.data;
  } catch {
    encargados.value = [];
  }
}

// Solo se ofrecen actividades activas del ciclo escolar activo: una actividad
// de un ciclo cerrado ya no se puede cobrar (el backend también lo valida).
async function cargarCatalogoActividades() {
  try {
    const [respuestaActividades, respuestaCiclos] = await Promise.all([
      api.get('/actividades'),
      api.get('/ciclo-escolar'),
    ]);
    const cicloActivo = respuestaCiclos.data.find((c: any) => c.estado === 'activo');
    catalogoActividades.value = cicloActivo
      ? respuestaActividades.data.filter(
          (a: ActividadCatalogo) => a.estado === 'activa' && a.id_ciclo === cicloActivo.id_ciclo,
        )
      : [];
  } catch {
    catalogoActividades.value = [];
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
    cargarCatalogoActividades();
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
  { etiqueta: 'Pagos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Pagos Anulados', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Pagos', valor: pagos.value.length, icono: 'bi-ticket-perforated', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

const refCrearPagoActividad = ref<InstanceType<typeof CrearPagoActividad> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

async function onGuardarPago(datos: DatosNuevoPagoActividad) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/pagos-actividades', datos);
    refCrearPagoActividad.value?.cerrar();
    await Promise.all([cargarPagos(), cargarCatalogoActividades()]);
    refAvisoExito.value?.mostrar('Pago de actividades registrado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar el pago';
  } finally {
    guardandoCreacion.value = false;
  }
}

const refModalReporteIngresoActividad = ref<InstanceType<typeof ModalReporteIngresoActividad> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteActividades(filtros: FiltrosReportePagoActividad) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-actividades/reportes/ingresos', {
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
      `reporte-actividades-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteIngresoActividad.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const pagoDetalle = ref<PagoActividadConDetalle | null>(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref<string | null>(null);

async function verDetalle(pago: PagoActividad) {
  errorDetalle.value = null;
  pagoDetalle.value = null;
  cargandoDetalle.value = true;
  abrirModal('modalDetallePagoActividad');

  try {
    const response = await api.get(`/pagos-actividades/${pago.id_pago}`);
    pagoDetalle.value = response.data;
  } catch (err) {
    errorDetalle.value = 'No se pudo cargar el detalle del pago';
  } finally {
    cargandoDetalle.value = false;
  }
}

// Comprobante PDF de un pago activo (un solo pago, no el reporte por rango de fechas).
const idDescargandoComprobante = ref<number | null>(null);

async function descargarComprobante(pago: PagoActividad) {
  error.value = '';
  idDescargandoComprobante.value = pago.id_pago;

  try {
    const response = await api.get(`/pagos-actividades/${pago.id_pago}/comprobante`, { responseType: 'blob' });
    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `comprobante-actividades-${pago.id_pago}.pdf`;
    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
  } catch (err) {
    error.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el comprobante');
  } finally {
    idDescargandoComprobante.value = null;
  }
}

const pagoParaAnular = ref<PagoActividad | null>(null);
const anulando = ref(false);
const errorAnulacion = ref<string | null>(null);
const refAnularPago = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);

function solicitarAnulacion(pago: PagoActividad) {
  errorAnulacion.value = null;
  pagoParaAnular.value = pago;
  abrirModal('modalAnularPagoActividad');
}

// El backend exige el motivo y lo guarda en la bitácora junto con el usuario y la fecha
// (el servidor sella la fecha).
async function confirmarAnulacion(datos: { motivo: string }) {
  if (!pagoParaAnular.value) return;

  anulando.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/pagos-actividades/${pagoParaAnular.value.id_pago}/anular`, { motivo: datos.motivo });
    await Promise.all([cargarPagos(), cargarCatalogoActividades()]);
    refAvisoExito.value?.mostrar('Pago anulado correctamente');
    refAnularPago.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular el pago';
  } finally {
    anulando.value = false;
  }
}

// --- Motivo de anulación del pago ---
const pagoSeleccionadoMotivo = ref<PagoActividad | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirMotivoAnulacion(pago: PagoActividad) {
  pagoSeleccionadoMotivo.value = pago;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalMotivoAnulacionPagoActividad');

  try {
    const response = await api.get(`/pagos-actividades/${pago.id_pago}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de este pago';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-pago-actividades min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Pago de Actividades</h1>
        <p class="text-secondary mb-0">Registrar y anular los pagos de actividades realizados por los encargados.</p>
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
            @click="abrirModal('modalReporteIngresoActividad')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Actividades
          </button>
          <button
            v-if="permisosService.puede(MODULO, 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearPagoActividad')"
          >
            <i class="bi bi-plus-lg me-1"></i>Registrar Pago
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de pagos de actividades.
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

    <CrearPagoActividad
      ref="refCrearPagoActividad"
      :encargados="encargados"
      :catalogo-actividades="catalogoActividades"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPago"
    />

    <DetallePagoActividad :pago="pagoDetalle" :cargando="cargandoDetalle" :error="errorDetalle" />

    <ModalReporteIngresoActividad
      ref="refModalReporteIngresoActividad"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteActividades"
    />

    <ModalAnularConMotivo
      id="modalAnularPagoActividad"
      ref="refAnularPago"
      titulo="Anular Pago de Actividades"
      texto-anular="Anular Pago"
      placeholder-motivo="Ej. el pago se registró con un monto equivocado"
      ayuda-motivo="Queda registro de este motivo y de quién anuló el pago."
      :guardando="anulando"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacion"
    >
      <p v-if="pagoParaAnular" class="mb-0">
        ¿Deseas anular el pago de <strong>{{ pagoParaAnular.encargado }}</strong> por
        <strong>Q{{ Number(pagoParaAnular.total).toFixed(2) }}</strong>? Esta acción no se puede deshacer.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalMotivoAnulacionPagoActividad"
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
.pagina-pago-actividades {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-pago-actividades .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-actividades .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-actividades .form-control:focus,
.pagina-pago-actividades .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-pago-actividades thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
