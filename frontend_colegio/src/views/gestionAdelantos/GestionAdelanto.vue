<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import CrearAdelanto from './CrearAdelanto.vue';
import EditarAdelanto from './EditarAdelanto.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import ModalMotivoAnulacion from '@/components/modales/ModalMotivoAnulacion.vue';
import type { HistorialAnulacion } from '@/components/modales/tiposModales';
import ModalReporteAdelanto from './ModalReporteAdelanto.vue';
import type {
  Adelanto,
  CicloOpcion,
  DatosAnulacionAdelanto,
  DatosEdicionAdelanto,
  DatosNuevoAdelanto,
  EmpleadoDisponible,
  FiltrosReporteAdelanto,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const adelantos = ref<Adelanto[]>([]);
const empleadosDisponibles = ref<EmpleadoDisponible[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarAdelantos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/adelantos');
    adelantos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los adelantos';
  } finally {
    cargando.value = false;
  }
}

// Catálogo para el buscador de empleado de los modales de crear/editar. Si falla,
// esos selectores quedan vacíos; el resto de la pantalla sigue funcionando.
// /empleados/selector ya devuelve solo empleados activos.
async function cargarEmpleadosDisponibles() {
  try {
    const response = await api.get('/empleados/selector');
    empleadosDisponibles.value = response.data as EmpleadoDisponible[];
  } catch (err) {
    empleadosDisponibles.value = [];
  }
}

// A diferencia del catálogo de empleados, aquí SÍ se cargan también los ciclos
// cerrados: el reporte de adelantos debe poder consultar ciclos anteriores.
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
  if (permisosService.puede('adelantos', 'ver')) {
    cargarAdelantos();
  }
  cargarEmpleadosDisponibles();
  if (permisosService.puede('adelantos', 'Reporte-Adelantos')) {
    cargarCiclos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');

const refCrearAdelanto = ref<InstanceType<typeof CrearAdelanto> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);

const adelantoSeleccionado = ref<Adelanto | null>(null);
const refEditarAdelanto = ref<InstanceType<typeof EditarAdelanto> | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);

const adelantoAAnular = ref<Adelanto | null>(null);
const refAnularAdelanto = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const anulando = ref(false);
const errorAnular = ref<string | null>(null);

// --- Motivo de anulación del adelanto ---
const adelantoSeleccionadoHistorial = ref<Adelanto | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const refModalReporteAdelanto = ref<InstanceType<typeof ModalReporteAdelanto> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteAdelantos(filtros: FiltrosReporteAdelanto) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/adelantos/reportes/periodo', {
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
      `reporte-adelantos-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteAdelanto.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const adelantosFiltrados = computed(() =>
  adelantos.value.filter((a) => {
    const texto = `${a.nombre} ${a.apellido}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || a.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalPendientes = computed(() => adelantos.value.filter((a) => a.estado === 'pendiente').length);
const totalDescontados = computed(() => adelantos.value.filter((a) => a.estado === 'descontado').length);
const totalAnulados = computed(() => adelantos.value.filter((a) => a.estado === 'anulado').length);

// TablaListado solo tiene noción de "activos/inactivos" (dos estados); un adelanto
// tiene tres. Se mapea "activo" = todavía vigente (pendiente o descontado, no
// cancelado) e "inactivo" = anulado, para reutilizar el mismo pie de tabla. El
// desglose real de los tres estados se ve arriba, en las tarjetas.
const totalVigentes = computed(() => adelantos.value.length - totalAnulados.value);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Pendientes', valor: totalPendientes.value, icono: 'bi-hourglass-split', clase: 'bg-warning-subtle text-warning-emphasis' },
  { etiqueta: 'Descontados', valor: totalDescontados.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Anulados', valor: totalAnulados.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Adelantos', valor: adelantos.value.length, icono: 'bi-plus-circle', clase: 'bg-primary-subtle text-primary-emphasis' },
]);

function puedeEditar(adelanto: Adelanto) {
  return adelanto.estado === 'pendiente' && Number(adelanto.saldo_pendiente) === Number(adelanto.monto_total);
}

function abrirEdicion(adelanto: Adelanto) {
  adelantoSeleccionado.value = adelanto;
  abrirModal('modalEditarAdelanto');
}

function abrirAnular(adelanto: Adelanto) {
  errorAnular.value = null;
  adelantoAAnular.value = adelanto;
  abrirModal('modalAnularAdelanto');
}

async function onGuardarAdelanto(datos: DatosNuevoAdelanto) {
  errorCreacion.value = null;

  if (!datos.id_empleado || !datos.monto_total || datos.monto_total <= 0 || !datos.fecha || !datos.motivo) {
    errorCreacion.value = 'Completa el empleado, un monto mayor a 0, la fecha y la razón del adelanto';
    return;
  }
  if (datos.fecha !== fechaLocalHoy() && !datos.motivo_bitacora) {
    errorCreacion.value = 'Indica el motivo de la fecha, porque no es la de hoy';
    return;
  }

  guardandoCreacion.value = true;

  try {
    await api.post('/adelantos', {
      id_empleado: datos.id_empleado,
      monto_total: datos.monto_total,
      fecha: datos.fecha,
      motivo: datos.motivo,
      motivo_bitacora: datos.motivo_bitacora,
    });
    refCrearAdelanto.value?.cerrar();
    await cargarAdelantos();
    refAvisoExito.value?.mostrar('Adelanto creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo crear el adelanto';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarAdelanto(datos: DatosEdicionAdelanto) {
  errorEdicion.value = null;

  if (!datos.monto_total || datos.monto_total <= 0 || !datos.motivo || !datos.motivo_bitacora) {
    errorEdicion.value = 'Completa un monto mayor a 0, la razón del adelanto y el motivo del cambio';
    return;
  }

  guardandoEdicion.value = true;

  try {
    // El empleado y la fecha no se editan, por eso no se mandan.
    await api.patch(`/adelantos/${datos.id_adelanto}`, {
      monto_total: datos.monto_total,
      motivo: datos.motivo,
      motivo_bitacora: datos.motivo_bitacora,
    });
    refEditarAdelanto.value?.cerrar();
    await cargarAdelantos();
    refAvisoExito.value?.mostrar('Adelanto actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el adelanto';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function onConfirmarAnular(datos: DatosAnulacionAdelanto) {
  if (!adelantoAAnular.value) {
    return;
  }
  errorAnular.value = null;
  anulando.value = true;

  try {
    await api.patch(`/adelantos/${adelantoAAnular.value.id_adelanto}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    refAnularAdelanto.value?.cerrar();
    await cargarAdelantos();
    refAvisoExito.value?.mostrar('Adelanto anulado correctamente');
  } catch (err: any) {
    errorAnular.value = err.response?.data?.message ?? 'No se pudo anular el adelanto';
  } finally {
    anulando.value = false;
  }
}

async function abrirHistorialAnulacion(adelanto: Adelanto) {
  adelantoSeleccionadoHistorial.value = adelanto;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionAdelanto');

  try {
    const response = await api.get(`/adelantos/${adelanto.id_adelanto}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de este adelanto';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-adelantos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Adelantos</h1>
        <p class="text-secondary mb-0">Registrar adelantos de salario y darles seguimiento hasta que se descuenten.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('adelantos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por empleado…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="descontado">Descontados</option>
            <option value="anulado">Anulados</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('adelantos', 'Reporte-Adelantos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteAdelanto')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Adelantos
          </button>
          <button
            v-if="permisosService.puede('adelantos', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearAdelanto')"
          >
            <i class="bi bi-plus-lg me-1"></i>Nuevo Adelanto
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('adelantos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de adelantos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

      <TablaListado
        :items="adelantosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="7"
        nombre-entidad-plural="adelantos"
        :total-sin-filtrar="adelantos.length"
        :total-activos="totalVigentes"
        :total-inactivos="totalAnulados"
      >
        <template #encabezado>
          <tr>
            <th>Empleado</th>
            <th>Fecha</th>
            <th>Motivo</th>
            <th class="text-end">Monto Total</th>
            <th class="text-end">Saldo Pendiente</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: adelanto }">
          <tr>
            <td class="fw-semibold text-dark">{{ adelanto.nombre }} {{ adelanto.apellido }}</td>
            <td>{{ formatearFecha(String(adelanto.fecha)) }}</td>
            <td class="align-middle">
              <span
                class="d-inline-block text-truncate text-secondary"
                style="max-width: 220px"
                :title="adelanto.motivo"
              >
                {{ adelanto.motivo || '—' }}
              </span>
            </td>
            <td class="text-end">Q{{ Number(adelanto.monto_total).toFixed(2) }}</td>
            <td class="text-end">Q{{ Number(adelanto.saldo_pendiente).toFixed(2) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-warning-subtle text-warning-emphasis': adelanto.estado === 'pendiente',
                  'bg-success-subtle text-success': adelanto.estado === 'descontado',
                  'bg-danger-subtle text-danger': adelanto.estado === 'anulado',
                }"
              >
                {{ adelanto.estado.toUpperCase() }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('adelantos', 'editar') && puedeEditar(adelanto)"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(adelanto)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('adelantos', 'editar') && !puedeEditar(adelanto) && adelanto.estado !== 'anulado'"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  disabled
                  title="Ya tiene abonos aplicados, no se puede editar"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('adelantos', 'anular') && adelanto.estado !== 'anulado'"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="abrirAnular(adelanto)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
                <button
                  v-if="permisosService.puede('adelantos', 'ver') && adelanto.estado === 'anulado'"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirHistorialAnulacion(adelanto)"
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

    <CrearAdelanto
      ref="refCrearAdelanto"
      :empleados="empleadosDisponibles"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarAdelanto"
    />

    <EditarAdelanto
      ref="refEditarAdelanto"
      :adelanto="adelantoSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarAdelanto"
    />

    <ModalAnularConMotivo
      id="modalAnularAdelanto"
      ref="refAnularAdelanto"
      titulo="Anular Adelanto"
      texto-anular="Anular Adelanto"
      placeholder-motivo="Ej. el empleado ya no lo necesita"
      ayuda-motivo="Queda registro de este motivo y quién anuló el adelanto."
      :guardando="anulando"
      :error="errorAnular"
      @confirmar="onConfirmarAnular"
    >
      <p v-if="adelantoAAnular" class="mb-0">
        ¿Confirmas anular el adelanto de
        <strong>Q{{ Number(adelantoAAnular.monto_total).toFixed(2) }}</strong>
        de <strong>{{ adelantoAAnular.nombre }} {{ adelantoAAnular.apellido }}</strong>? Esta acción no se puede
        deshacer. Si todavía tiene saldo pendiente
        (Q{{ Number(adelantoAAnular.saldo_pendiente).toFixed(2) }}), dejará de descontarse en las próximas
        planillas.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionAdelanto"
      titulo="Motivo de Anulación del Adelanto"
      :descripcion="adelantoSeleccionadoHistorial ? `${adelantoSeleccionadoHistorial.nombre} ${adelantoSeleccionadoHistorial.apellido}` : null"
      texto-sin-motivo="Este adelanto no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <ModalReporteAdelanto
      ref="refModalReporteAdelanto"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteAdelantos"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-adelantos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-adelantos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-adelantos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-adelantos .form-control:focus,
.pagina-adelantos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-adelantos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
