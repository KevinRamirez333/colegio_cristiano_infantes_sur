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
import CrearPagoInscripcion from './CrearPagoInscripcion.vue';
import DetallePagoInscripcion from './DetallePagoInscripcion.vue';
import ModalReporteIngresoInscripcion from './ModalReporteIngresoInscripcion.vue';
import type {
  AlumnoOpcion,
  CicloOpcion,
  DatosNuevoPagoInscripcion,
  EncargadoOpcion,
  FiltrosReportePagoInscripcion,
  GradoCatalogo,
  PagoInscripcion,
  PagoInscripcionConDetalle,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const MODULO = 'Pago-Inscripciones';

const pagos = ref<PagoInscripcion[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPagos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/pagos-inscripciones');
    pagos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los pagos de inscripción';
  } finally {
    cargando.value = false;
  }
}

// Catálogos para el modal de creación. Si fallan, ese modal queda con listas
// vacías pero el resto de la pantalla (listado, ver detalle, anular) sigue
// funcionando con normalidad.
const encargados = ref<EncargadoOpcion[]>([]);
const ciclos = ref<CicloOpcion[]>([]);
const grados = ref<GradoCatalogo[]>([]);
const alumnos = ref<AlumnoOpcion[]>([]);

async function cargarEncargados() {
  try {
    const response = await api.get('/encargados');
    encargados.value = response.data.filter((e: any) => e.estado === 'activo');
  } catch {
    encargados.value = [];
  }
}

// Para el modo "buscar por alumno" del modal de creación (cuando no se tiene a
// mano el nombre del encargado que va a pagar).
async function cargarAlumnos() {
  try {
    const response = await api.get('/alumnos');
    alumnos.value = response.data.filter((a: AlumnoOpcion) => a.estado === 'activo');
  } catch {
    alumnos.value = [];
  }
}

// El modal de creación solo usa el ciclo ACTIVO (no es seleccionable: no puede
// haber más de uno activo a la vez). Se trae la lista completa igual que en
// Pago-Actividades porque CrearPagoInscripcion.vue busca el activo dentro de ella.
async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data.filter((c: CicloOpcion) => c.estado !== 'cerrado');
  } catch {
    ciclos.value = [];
  }
}

async function cargarGrados() {
  try {
    const response = await api.get('/grados');
    grados.value = response.data.filter((g: GradoCatalogo) => g.estado === 'activo');
  } catch {
    grados.value = [];
  }
}

// A diferencia de `ciclos` (que solo trae el activo para el modal de creación),
// el reporte de ingresos debe poder consultar también ciclos cerrados, igual
// que en Pago-Uniformes. Se carga por separado para no afectar ese modal.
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
    cargarCiclos();
    cargarGrados();
    cargarAlumnos();
  }
  if (permisosService.puede(MODULO, 'Reporte-Ingresos')) {
    cargarCiclosReporte();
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
  { etiqueta: 'Total de Pagos', valor: pagos.value.length, icono: 'bi-credit-card', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

const refCrearPagoInscripcion = ref<InstanceType<typeof CrearPagoInscripcion> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

async function onGuardarPago(datos: DatosNuevoPagoInscripcion) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/pagos-inscripciones', datos);
    refCrearPagoInscripcion.value?.cerrar();
    await cargarPagos();
    refAvisoExito.value?.mostrar('Pago de inscripción registrado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar el pago';
  } finally {
    guardandoCreacion.value = false;
  }
}

const refModalReporteIngresoInscripcion = ref<InstanceType<typeof ModalReporteIngresoInscripcion> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteInscripciones(filtros: FiltrosReportePagoInscripcion) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-inscripciones/reportes/ingresos', {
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
      `reporte-inscripciones-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteIngresoInscripcion.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const pagoDetalle = ref<PagoInscripcionConDetalle | null>(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref<string | null>(null);

async function verDetalle(pago: PagoInscripcion) {
  errorDetalle.value = null;
  pagoDetalle.value = null;
  cargandoDetalle.value = true;
  abrirModal('modalDetallePagoInscripcion');

  try {
    const response = await api.get(`/pagos-inscripciones/${pago.id_pago}`);
    pagoDetalle.value = response.data;
  } catch (err) {
    errorDetalle.value = 'No se pudo cargar el detalle del pago';
  } finally {
    cargandoDetalle.value = false;
  }
}

const pagoParaAnular = ref<PagoInscripcion | null>(null);
const anulando = ref(false);
const refConfirmarAnulacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);

function solicitarAnulacion(pago: PagoInscripcion) {
  pagoParaAnular.value = pago;
  abrirModal('modalConfirmarAnulacionPagoInscripcion');
}

async function confirmarAnulacion() {
  if (!pagoParaAnular.value) return;

  anulando.value = true;
  error.value = '';
  try {
    await api.patch(`/pagos-inscripciones/${pagoParaAnular.value.id_pago}/anular`);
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
  <div class="pagina-pago-inscripciones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Pago de Inscripciones</h1>
        <p class="text-secondary mb-0">Registrar y anular los pagos de inscripción realizados por los encargados.</p>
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
            @click="abrirModal('modalReporteIngresoInscripcion')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Inscripciones
          </button>
          <button
            v-if="permisosService.puede(MODULO, 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearPagoInscripcion')"
          >
            <i class="bi bi-plus-lg me-1"></i>Registrar Pago
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de pagos de inscripción.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="pagosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="7"
        nombre-entidad-plural="pagos"
        :total-sin-filtrar="pagos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
        etiqueta-inactivos="Anulados"
      >
        <template #encabezado>
          <tr>
            <th>Fecha</th>
            <th>Encargado</th>
            <th>Alumnos</th>
            <th>Ciclo</th>
            <th class="text-end">Total</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: pago }">
          <tr>
            <td>{{ formatearFecha(pago.fecha) }}</td>
            <td class="fw-semibold text-dark">{{ pago.encargado }}</td>
            <td>{{ pago.alumnos || '—' }}</td>
            <td>{{ pago.ciclo_descripcion || pago.ciclo_anio }}</td>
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

    <CrearPagoInscripcion
      ref="refCrearPagoInscripcion"
      :encargados="encargados"
      :ciclos="ciclos"
      :grados="grados"
      :alumnos="alumnos"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarPago"
    />

    <DetallePagoInscripcion :pago="pagoDetalle" :cargando="cargandoDetalle" :error="errorDetalle" />

    <ModalReporteIngresoInscripcion
      ref="refModalReporteIngresoInscripcion"
      :ciclos="ciclosReporte"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteInscripciones"
    />

    <ModalConfirmacion
      id="modalConfirmarAnulacionPagoInscripcion"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Pago de Inscripción"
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
.pagina-pago-inscripciones {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-pago-inscripciones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-inscripciones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-pago-inscripciones .form-control:focus,
.pagina-pago-inscripciones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-pago-inscripciones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
