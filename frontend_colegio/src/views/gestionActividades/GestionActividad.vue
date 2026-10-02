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
import CrearActividad from './CrearActividad.vue';
import EditarActividad from './EditarActividad.vue';
import HistorialPrecioActividad from './HistorialPrecioActividad.vue';
import ModalReporteActividades from './ModalReporteActividades.vue';
import type {
  Actividad,
  CicloOpcionReporte,
  DatosEdicionActividad,
  DatosNuevaActividad,
  FiltrosReporteActividades,
  HistorialPrecioActividad as HistorialPrecio,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { fechaHoraLocalAhora } from '@/utils/fechaLocal';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const actividades = ref<Actividad[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarActividades() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/actividades');
    actividades.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las actividades';
  } finally {
    cargando.value = false;
  }
}

const ciclosCatalogo = ref<CicloOpcionReporte[]>([]);
async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclosCatalogo.value = response.data;
  } catch {
    ciclosCatalogo.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('actividades', 'ver')) {
    cargarActividades();
  }
  if (permisosService.puede('actividades', 'reporte-programadas')) {
    cargarCiclos();
  }
});

const busqueda = ref('');
const filtroTipo = ref('');
const filtroEstado = ref('');
const actividadSeleccionada = ref<Actividad | null>(null);
const refCrearActividad = ref<InstanceType<typeof CrearActividad> | null>(null);
const refEditarActividad = ref<InstanceType<typeof EditarActividad> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const actividadParaAnular = ref<Actividad | null>(null);
const refConfirmarAnulacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoAnulacion = ref(false);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const actividadesFiltradas = computed(() =>
  actividades.value.filter((a) => {
    const coincideTexto = a.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideTipo = !filtroTipo.value || a.tipo === filtroTipo.value;
    const coincideEstado = !filtroEstado.value || a.estado === filtroEstado.value;
    return coincideTexto && coincideTipo && coincideEstado;
  }),
);

const totalActivas = computed(() => actividades.value.filter((a) => a.estado === 'activa').length);
const totalAnuladas = computed(() => actividades.value.filter((a) => a.estado === 'anulada').length);
const totalFinalizadas = computed(() => actividades.value.filter((a) => a.estado === 'finalizada').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Actividades Activas', valor: totalActivas.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Actividades Finalizadas', valor: totalFinalizadas.value, icono: 'bi-check2-circle', clase: 'bg-info-subtle text-info-emphasis' },
  { etiqueta: 'Actividades Anuladas', valor: totalAnuladas.value, icono: 'bi-slash-circle', clase: 'bg-secondary-subtle text-secondary' },
  { etiqueta: 'Total de Actividades', valor: actividades.value.length, icono: 'bi-stars', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearActividad');
}

function abrirEdicion(actividad: Actividad) {
  errorEdicion.value = null;
  actividadSeleccionada.value = actividad;
  abrirModal('modalEditarActividad');
}

async function onGuardarActividad(datos: DatosNuevaActividad) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/actividades', {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      tipo: datos.tipo,
      monto: datos.monto,
      fecha_actividad: datos.fecha_actividad,
      hora_inicio: datos.hora_inicio,
    });
    refCrearActividad.value?.cerrar();
    await cargarActividades();
    refAvisoExito.value?.mostrar('Actividad creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la actividad';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarActividad(datos: DatosEdicionActividad) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/actividades/${datos.id_actividad}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      tipo: datos.tipo,
      monto: datos.monto,
      fecha_actividad: datos.fecha_actividad,
      hora_inicio: datos.hora_inicio,
      motivo: datos.motivo,
      // Solo se manda fecha_modificacion cuando hay motivo (o sea, cuando el monto
      // cambió): si no cambió, el backend no escribe historial y este campo se ignora.
      fecha_modificacion: datos.motivo ? fechaHoraLocalAhora() : undefined,
    });
    refEditarActividad.value?.cerrar();
    await cargarActividades();
    refAvisoExito.value?.mostrar('Actividad actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la actividad';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteActividades = ref<InstanceType<typeof ModalReporteActividades> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteActividades(filtros: FiltrosReporteActividades) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/actividades/reportes/periodo', {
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
      `actividades-programadas-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteActividades.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

// --- Historial de precio de la actividad ---
const actividadSeleccionadaHistorial = ref<Actividad | null>(null);
const historialPrecio = ref<HistorialPrecio[]>([]);
const cargandoHistorialPrecio = ref(false);
const errorHistorialPrecio = ref<string | null>(null);

async function abrirHistorialPrecio(actividad: Actividad) {
  actividadSeleccionadaHistorial.value = actividad;
  historialPrecio.value = [];
  errorHistorialPrecio.value = null;
  cargandoHistorialPrecio.value = true;
  abrirModal('modalHistorialPrecioActividad');

  try {
    const response = await api.get(`/actividades/${actividad.id_actividad}/historial`);
    historialPrecio.value = response.data;
  } catch (err) {
    errorHistorialPrecio.value = 'No se pudo cargar el historial de esta actividad';
  } finally {
    cargandoHistorialPrecio.value = false;
  }
}

async function alternarEstadoActividad(actividad: Actividad) {
  idCambiandoEstado.value = actividad.id_actividad;
  error.value = '';

  try {
    const activo = actividad.estado !== 'activa';
    await api.patch(`/actividades/${actividad.id_actividad}/estado`, { activo });
    await cargarActividades();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado de la actividad';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar una actividad no pide confirmación (acción de bajo riesgo); anularla
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoActividad(actividad: Actividad) {
  if (actividad.estado === 'activa') {
    actividadParaAnular.value = actividad;
    abrirModal('modalConfirmarAnularActividad');
    return;
  }
  alternarEstadoActividad(actividad);
}

async function confirmarAnulacionActividad() {
  if (!actividadParaAnular.value) {
    return;
  }
  confirmandoAnulacion.value = true;
  await alternarEstadoActividad(actividadParaAnular.value);
  confirmandoAnulacion.value = false;
  refConfirmarAnulacion.value?.cerrar();
}
</script>

<template>
  <div class="pagina-actividades min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Actividades</h1>
        <p class="text-secondary mb-0">Registrar, modificar y anular las actividades del centro educativo.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('actividades', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroTipo" class="form-select" style="max-width: 180px">
            <option value="">Todos los tipos</option>
            <option value="académica">Académica</option>
            <option value="cultural">Cultural</option>
            <option value="deportiva">Deportiva</option>
          </select>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activa">Activas</option>
            <option value="finalizada">Finalizadas</option>
            <option value="anulada">Anuladas</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('actividades', 'reporte-programadas')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteActividades')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('actividades', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nueva Actividad
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('actividades', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de actividades.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="actividadesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="actividades"
        :total-sin-filtrar="actividades.length"
        :total-activos="totalActivas"
        :total-inactivos="totalAnuladas + totalFinalizadas"
        etiqueta-inactivos="No vigentes"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Tipo</th>
            <th class="text-end">Monto</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: actividad }">
          <tr>
            <td class="fw-semibold text-dark">{{ actividad.nombre }}</td>
            <td class="text-capitalize">{{ actividad.tipo }}</td>
            <td class="text-end">
              <span v-if="Number(actividad.monto) === 0" class="badge rounded-pill bg-secondary-subtle text-secondary">
                SIN COSTO
              </span>
              <template v-else>Q{{ Number(actividad.monto).toFixed(2) }}</template>
            </td>
            <td>
              <div>{{ formatearFecha(actividad.fecha_actividad ?? '') || '—' }}</div>
              <div v-if="actividad.hora_inicio" class="small text-secondary">{{ actividad.hora_inicio }}</div>
            </td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-success-subtle text-success': actividad.estado === 'activa',
                  'bg-info-subtle text-info-emphasis': actividad.estado === 'finalizada',
                  'bg-secondary-subtle text-secondary': actividad.estado === 'anulada',
                }"
              >
                {{ actividad.estado === 'activa' ? 'ACTIVA' : actividad.estado === 'finalizada' ? 'FINALIZADA' : 'ANULADA' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('actividades', 'editar') && actividad.estado === 'activa'"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(actividad)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="actividad.estado !== 'finalizada' && permisosService.puede('actividades', actividad.estado === 'activa' ? 'anular' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="actividad.estado === 'activa' ? 'Anular' : 'Activar'"
                  :disabled="idCambiandoEstado === actividad.id_actividad"
                  @click="solicitarCambioEstadoActividad(actividad)"
                >
                  <i class="bi" :class="actividad.estado === 'activa' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
                <button
                  v-if="permisosService.puede('actividades', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver historial de precio"
                  @click="abrirHistorialPrecio(actividad)"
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

    <CrearActividad
      ref="refCrearActividad"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarActividad"
    />

    <EditarActividad
      ref="refEditarActividad"
      :actividad="actividadSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarActividad"
    />

    <HistorialPrecioActividad
      :actividad="actividadSeleccionadaHistorial?.nombre ?? null"
      :historial="historialPrecio"
      :cargando="cargandoHistorialPrecio"
      :error="errorHistorialPrecio"
    />

    <ModalConfirmacion
      id="modalConfirmarAnularActividad"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Actividad"
      :mensaje="`¿Deseas anular la actividad &quot;${actividadParaAnular?.nombre ?? ''}&quot;? Podrás reactivarla más adelante.`"
      texto-confirmar="Anular"
      texto-confirmando="Anulando…"
      variante="peligro"
      :confirmando="confirmandoAnulacion"
      @confirmar="confirmarAnulacionActividad"
    />

    <ModalReporteActividades
      ref="refModalReporteActividades"
      :ciclos="ciclosCatalogo"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteActividades"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-actividades {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-actividades .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-actividades .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-actividades .form-control:focus,
.pagina-actividades .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-actividades thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
