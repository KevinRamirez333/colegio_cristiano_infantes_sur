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
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import CrearEgreso from './CrearEgreso.vue';
import ModalReporteEgreso from './ModalReporteEgreso.vue';
import type { CicloOpcion, DatosNuevoEgreso, Egreso, FiltrosReporteEgreso, TipoEgresoOpcion } from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { NOMBRES_MESES } from '@/utils/meses';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const MODULO = 'Egresos';

const egresos = ref<Egreso[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarEgresos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/egresos');
    egresos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los egresos';
  } finally {
    cargando.value = false;
  }
}

// Catálogo para el modal de creación. Si falla, ese modal queda con la lista
// vacía pero el resto de la pantalla (listado, anular) sigue funcionando normal.
const catalogoTiposEgreso = ref<TipoEgresoOpcion[]>([]);

async function cargarCatalogoTiposEgreso() {
  try {
    const response = await api.get('/tipos-egreso');
    catalogoTiposEgreso.value = response.data.filter((t: TipoEgresoOpcion) => t.estado === 'activo');
  } catch {
    catalogoTiposEgreso.value = [];
  }
}

// A diferencia de otros módulos, aquí se cargan TODOS los ciclos (activos y
// cerrados) sin filtrar: el reporte de egresos debe poder consultar también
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
    cargarEgresos();
  }
  if (permisosService.puede(MODULO, 'crear')) {
    cargarCatalogoTiposEgreso();
  }
  if (permisosService.puede(MODULO, 'Reporte-Egresos')) {
    cargarCiclos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const filtroMes = ref('');

// El mes se extrae directamente del string 'YYYY-MM-DD' (sin pasar por Date) para no
// arrastrar el mismo problema de zona horaria que formatearFecha ya evita en otras pantallas.
function mesDeFecha(fecha: string): number {
  return Number(String(fecha).split('-')[1]);
}

const egresosFiltrados = computed(() =>
  egresos.value.filter((e) => {
    const coincideTexto = e.tipo_egreso.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || e.estado === filtroEstado.value;
    const coincideMes = !filtroMes.value || mesDeFecha(e.fecha) === Number(filtroMes.value);
    return coincideTexto && coincideEstado && coincideMes;
  }),
);

const totalActivos = computed(() => egresos.value.filter((e) => e.estado === 'activo').length);
const totalInactivos = computed(() => egresos.value.filter((e) => e.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Egresos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Egresos Anulados', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Egresos', valor: egresos.value.length, icono: 'bi-cash-stack', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

const refCrearEgreso = ref<InstanceType<typeof CrearEgreso> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

async function onGuardarEgreso(datos: DatosNuevoEgreso) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/egresos', datos);
    refCrearEgreso.value?.cerrar();
    await cargarEgresos();
    refAvisoExito.value?.mostrar('Egreso registrado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo registrar el egreso';
  } finally {
    guardandoCreacion.value = false;
  }
}

const refModalReporteEgreso = ref<InstanceType<typeof ModalReporteEgreso> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteEgresos(filtros: FiltrosReporteEgreso) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/egresos/reportes/periodo', {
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
      `reporte-egresos-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteEgreso.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

const egresoParaAnular = ref<Egreso | null>(null);
const anulando = ref(false);
const errorAnulacion = ref<string | null>(null);
const refAnularEgreso = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);

function solicitarAnulacion(egreso: Egreso) {
  errorAnulacion.value = null;
  egresoParaAnular.value = egreso;
  abrirModal('modalAnularEgreso');
}

// El backend exige el motivo y lo guarda en la bitácora junto con el usuario y la fecha
// (el servidor sella la fecha).
async function confirmarAnulacion(datos: { motivo: string }) {
  if (!egresoParaAnular.value) return;

  anulando.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/egresos/${egresoParaAnular.value.id_egreso}/anular`, { motivo: datos.motivo });
    await cargarEgresos();
    refAvisoExito.value?.mostrar('Egreso anulado correctamente');
    refAnularEgreso.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular el egreso';
  } finally {
    anulando.value = false;
  }
}

// --- Motivo de anulación del egreso ---
const egresoSeleccionadoMotivo = ref<Egreso | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirMotivoAnulacion(egreso: Egreso) {
  egresoSeleccionadoMotivo.value = egreso;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalMotivoAnulacionEgreso');

  try {
    const response = await api.get(`/egresos/${egreso.id_egreso}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de este egreso';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-egresos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Control de Egresos</h1>
        <p class="text-secondary mb-0">Registrar y anular los egresos del colegio.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede(MODULO, 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por tipo de egreso…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Anulados</option>
          </select>
          <select v-model="filtroMes" class="form-select" style="max-width: 180px">
            <option value="">Todos los meses</option>
            <option v-for="(nombreMes, indice) in NOMBRES_MESES" :key="indice" :value="indice + 1">
              {{ nombreMes }}
            </option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede(MODULO, 'Reporte-Egresos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteEgreso')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Egresos
          </button>
          <button
            v-if="permisosService.puede(MODULO, 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirModal('modalCrearEgreso')"
          >
            <i class="bi bi-plus-lg me-1"></i>Registrar Egreso
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de egresos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="egresosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="egresos"
        :total-sin-filtrar="egresos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
        etiqueta-inactivos="Anulados"
      >
        <template #encabezado>
          <tr>
            <th class="text-center">ID Egreso</th>
            <th>Fecha</th>
            <th>Tipo de Egreso</th>
            <th>Descripción</th>
            <th class="text-end">Monto</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: egreso }">
          <tr>
            <td class="text-center">{{ egreso.id_egreso }}</td>
            <td>{{ formatearFecha(egreso.fecha) }}</td>
            <td class="fw-semibold text-dark text-capitalize">{{ egreso.tipo_egreso }}</td>
            <td>{{ egreso.descripcion || '—' }}</td>
            <td class="text-end">Q{{ Number(egreso.monto).toFixed(2) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="egreso.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ egreso.estado === 'activo' ? 'ACTIVO' : 'ANULADO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="egreso.estado === 'activo' && permisosService.puede(MODULO, 'anular')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="solicitarAnulacion(egreso)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
                <button
                  v-if="egreso.estado === 'inactivo' && permisosService.puede(MODULO, 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirMotivoAnulacion(egreso)"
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

    <CrearEgreso
      ref="refCrearEgreso"
      :tipos-egreso="catalogoTiposEgreso"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarEgreso"
    />

    <ModalReporteEgreso
      ref="refModalReporteEgreso"
      :ciclos="ciclos"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteEgresos"
    />

    <ModalAnularConMotivo
      id="modalAnularEgreso"
      ref="refAnularEgreso"
      titulo="Anular Egreso"
      texto-anular="Anular Egreso"
      placeholder-motivo="Ej. el egreso se registró con un monto equivocado"
      ayuda-motivo="Queda registro de este motivo y de quién anuló el egreso."
      :guardando="anulando"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacion"
    >
      <p v-if="egresoParaAnular" class="mb-0">
        ¿Deseas anular el egreso de <strong class="text-capitalize">{{ egresoParaAnular.tipo_egreso }}</strong> por
        <strong>Q{{ Number(egresoParaAnular.monto).toFixed(2) }}</strong>? Esta acción no se puede deshacer.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalMotivoAnulacionEgreso"
      titulo="Motivo de Anulación del Egreso"
      :descripcion="egresoSeleccionadoMotivo ? `${capitalizarTexto(egresoSeleccionadoMotivo.tipo_egreso)} · Q${Number(egresoSeleccionadoMotivo.monto).toFixed(2)}` : null"
      texto-sin-motivo="Este egreso no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-egresos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-egresos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-egresos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-egresos .form-control:focus,
.pagina-egresos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-egresos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
