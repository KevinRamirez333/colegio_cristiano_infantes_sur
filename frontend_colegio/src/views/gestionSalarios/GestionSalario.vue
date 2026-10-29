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
import CrearSalario from './CrearSalario.vue';
import DetalleSalario from './DetalleSalario.vue';
import ModalReporteSalario from './ModalReporteSalario.vue';
import { NOMBRES_MESES } from '@/utils/meses';
import type {
  CicloEscolarOpcion,
  CicloOpcionReporte,
  DatosNuevaPlanilla,
  FiltrosReporteSalarios,
  Planilla,
  PlanillaConDetalle,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const planillas = ref<Planilla[]>([]);
const ciclos = ref<CicloEscolarOpcion[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarPlanillas() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/planillas');
    planillas.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las planillas';
  } finally {
    cargando.value = false;
  }
}

// Catálogo para el selector de ciclo del modal de creación. Si falla, ese
// selector queda vacío pero el resto de la pantalla (listado, detalle,
// anular/reactivar) sigue funcionando con normalidad.
async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch (err) {
    ciclos.value = [];
  }
}

// A diferencia de `ciclos` (para el modal de creación), aquí se cargan TODOS
// los ciclos (activos y cerrados): el reporte de salarios debe poder consultar
// también periodos de ciclos anteriores.
const ciclosReporte = ref<CicloOpcionReporte[]>([]);

async function cargarCiclosReporte() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclosReporte.value = response.data;
  } catch (err) {
    ciclosReporte.value = [];
  }
}

onMounted(() => {
  // El reporte también necesita el listado de planillas (para saber qué meses
  // ya están generados), por eso se carga si se tiene cualquiera de los dos permisos.
  if (permisosService.puede('salarios', 'ver') || permisosService.puede('salarios', 'Reporte-Salarios')) {
    cargarPlanillas();
  }
  if (permisosService.puede('salarios', 'crear')) {
    cargarCiclos();
  }
  if (permisosService.puede('salarios', 'Reporte-Salarios')) {
    cargarCiclosReporte();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const refCrearSalario = ref<InstanceType<typeof CrearSalario> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const planillaParaAnular = ref<Planilla | null>(null);
const refAnularPlanilla = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const anulando = ref(false);
const errorAnular = ref<string | null>(null);

// --- Motivo de anulación de la planilla ---
const planillaSeleccionadaHistorial = ref<Planilla | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

const refModalReporteSalario = ref<InstanceType<typeof ModalReporteSalario> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteSalarios(filtros: FiltrosReporteSalarios) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/planillas/reportes/periodo', {
      params: {
        meses: filtros.meses.join(','),
        idCiclo: filtros.idCiclo,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `reporte-salarios-${filtros.idCiclo}-meses-${filtros.meses.join('-')}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteSalario.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const planillaDetalle = ref<PlanillaConDetalle | null>(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const planillasFiltradas = computed(() =>
  planillas.value.filter((p) => {
    const texto = `${NOMBRES_MESES[p.mes - 1]} ${p.ciclo_anio}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || p.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivas = computed(() => planillas.value.filter((p) => p.estado === 'activo').length);
const totalInactivas = computed(() => planillas.value.filter((p) => p.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Planillas Activas', valor: totalActivas.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Planillas Anuladas', valor: totalInactivas.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Planillas', valor: planillas.value.length, icono: 'bi-cash-coin', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

async function onGuardarSalario(datos: DatosNuevaPlanilla) {
  errorCreacion.value = null;

  if (!datos.id_ciclo || !datos.mes || !datos.fecha_pago) {
    errorCreacion.value = 'Completa el ciclo escolar, el mes y la fecha de pago';
    return;
  }

  guardandoCreacion.value = true;

  try {
    await api.post('/planillas', {
      id_ciclo: datos.id_ciclo,
      mes: datos.mes,
      fecha_pago: datos.fecha_pago,
    });
    refCrearSalario.value?.cerrar();
    await cargarPlanillas();
    refAvisoExito.value?.mostrar('Planilla generada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo generar la planilla';
  } finally {
    guardandoCreacion.value = false;
  }
}

// Solo se puede anular la última planilla activa del ciclo (la de mayor id): al anularla se
// devuelven los descuentos a los adelantos, y revertir una intermedia dejaría saldos
// inconsistentes. El backend lo valida igual; esto solo evita ofrecer un botón que fallaría.
function esUltimaActivaDelCiclo(planilla: Planilla) {
  if (planilla.estado !== 'activo') {
    return false;
  }
  return !planillas.value.some(
    (otra) => otra.estado === 'activo' && otra.id_ciclo === planilla.id_ciclo && otra.id_planilla > planilla.id_planilla,
  );
}

// Anular una planilla es definitivo: no existe la opción de reactivarla.
function solicitarAnulacionPlanilla(planilla: Planilla) {
  planillaParaAnular.value = planilla;
  errorAnular.value = null;
  abrirModal('modalAnularPlanilla');
}

async function abrirHistorialAnulacion(planilla: Planilla) {
  planillaSeleccionadaHistorial.value = planilla;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionPlanilla');

  try {
    const response = await api.get(`/planillas/${planilla.id_planilla}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de esta planilla';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}

async function onConfirmarAnular(datos: { motivo: string }) {
  if (!planillaParaAnular.value) {
    return;
  }
  errorAnular.value = null;
  anulando.value = true;

  try {
    await api.patch(`/planillas/${planillaParaAnular.value.id_planilla}/anular`, { motivo: datos.motivo });
    refAnularPlanilla.value?.cerrar();
    await cargarPlanillas();
    refAvisoExito.value?.mostrar('Planilla anulada correctamente');
  } catch (err: any) {
    errorAnular.value = err.response?.data?.message ?? 'No se pudo anular la planilla';
  } finally {
    anulando.value = false;
  }
}

async function verDetalle(planilla: Planilla) {
  errorDetalle.value = null;
  planillaDetalle.value = null;
  cargandoDetalle.value = true;
  abrirModal('modalDetalleSalario');

  try {
    const response = await api.get(`/planillas/${planilla.id_planilla}`);
    planillaDetalle.value = response.data;
  } catch (err) {
    errorDetalle.value = 'No se pudo cargar el detalle de la planilla';
  } finally {
    cargandoDetalle.value = false;
  }
}
</script>

<template>
  <div class="pagina-salarios min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Salarios</h1>
        <p class="text-secondary mb-0">Generar planillas mensuales y consultar el salario pagado a cada empleado.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('salarios', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por mes o año…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activas</option>
            <option value="inactivo">Anuladas</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('salarios', 'Reporte-Salarios')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteSalario')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Salarios
          </button>
          <button
            v-if="permisosService.puede('salarios', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearSalario')"
          >
            <i class="bi bi-plus-lg me-1"></i>Generar Planilla
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('salarios', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de planillas.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="planillasFiltradas"
        :cargando="cargando"
        :cantidad-columnas="4"
        nombre-entidad-plural="planillas"
        :total-sin-filtrar="planillas.length"
        :total-activos="totalActivas"
        :total-inactivos="totalInactivas"
      >
        <template #encabezado>
          <tr>
            <th>Mes</th>
            <th>Fecha de Pago</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: planilla }">
          <tr>
            <td class="fw-semibold text-dark">{{ NOMBRES_MESES[planilla.mes - 1] }}</td>
            <td>{{ formatearFecha(String(planilla.fecha_pago)) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="planilla.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ planilla.estado === 'activo' ? 'ACTIVA' : 'ANULADA' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('salarios', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver detalle"
                  @click="verDetalle(planilla)"
                >
                  <i class="bi bi-eye"></i>
                </button>
                <button
                  v-if="esUltimaActivaDelCiclo(planilla) && permisosService.puede('salarios', 'desactivar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="solicitarAnulacionPlanilla(planilla)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
                <button
                  v-if="planilla.estado === 'inactivo' && permisosService.puede('salarios', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirHistorialAnulacion(planilla)"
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

    <CrearSalario
      ref="refCrearSalario"
      :ciclos="ciclos"
      :planillas="planillas"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarSalario"
    />

    <DetalleSalario :planilla="planillaDetalle" :cargando="cargandoDetalle" :error="errorDetalle" />

    <ModalAnularConMotivo
      id="modalAnularPlanilla"
      ref="refAnularPlanilla"
      titulo="Anular Planilla"
      texto-anular="Anular Planilla"
      placeholder-motivo="Ej. se generó con el mes equivocado"
      ayuda-motivo="Queda registro de este motivo y quién anuló la planilla."
      :guardando="anulando"
      :error="errorAnular"
      @confirmar="onConfirmarAnular"
    >
      <p v-if="planillaParaAnular" class="mb-0">
        ¿Confirmas anular la planilla de
        <strong>{{ NOMBRES_MESES[planillaParaAnular.mes - 1] }} {{ planillaParaAnular.ciclo_anio }}</strong>?
        Esta acción no se puede deshacer. Los descuentos que se aplicaron a los adelantos se devuelven a su saldo
        pendiente (las planillas generadas antes de este registro no se pueden revertir).
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionPlanilla"
      titulo="Motivo de Anulación de la Planilla"
      :descripcion="planillaSeleccionadaHistorial ? `${NOMBRES_MESES[planillaSeleccionadaHistorial.mes - 1]} ${planillaSeleccionadaHistorial.ciclo_anio}` : null"
      texto-sin-motivo="Esta planilla no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <ModalReporteSalario
      ref="refModalReporteSalario"
      :ciclos="ciclosReporte"
      :planillas="planillas"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteSalarios"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-salarios {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-salarios .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-salarios .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-salarios .form-control:focus,
.pagina-salarios .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-salarios thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
