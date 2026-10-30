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
import CrearSuspension from './CrearSuspension.vue';
import EditarSuspension from './EditarSuspension.vue';
import ModalReporteSuspension from './ModalReporteSuspension.vue';
import type { AlumnoDisponible, DatosEdicionSuspension, DatosNuevaSuspension, FiltrosReporteSuspension, Suspension } from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha.ts';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const suspensiones = ref<Suspension[]>([]);
const catalogoAlumnos = ref<AlumnoDisponible[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarSuspensiones() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/suspensiones');
    suspensiones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las suspensiones';
  } finally {
    cargando.value = false;
  }
}

async function cargarCatalogoAlumnos() {
  try {
    const response = await api.get('/alumnos/selector');
    catalogoAlumnos.value = response.data;
  } catch (err) {
    // El catálogo solo alimenta el buscador de CrearSuspension; si falla, el
    // listado de suspensiones (lo importante de esta pantalla) igual se ve.
  }
}

onMounted(() => {
  if (permisosService.puede('suspensiones', 'ver')) {
    cargarSuspensiones();
  }
  if (permisosService.puede('suspensiones', 'crear')) {
    cargarCatalogoAlumnos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const suspensionSeleccionada = ref<Suspension | null>(null);
const refCrearSuspension = ref<InstanceType<typeof CrearSuspension> | null>(null);
const refEditarSuspension = ref<InstanceType<typeof EditarSuspension> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const suspensionParaAnular = ref<Suspension | null>(null);
const refConfirmarAnulacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoAnulacion = ref(false);
const errorAnulacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const suspensionesFiltradas = computed(() =>
  suspensiones.value.filter((s) => {
    const texto = busqueda.value.toLowerCase();
    const coincideTexto =
      !texto ||
      s.nombre.toLowerCase().includes(texto) ||
      s.apellido.toLowerCase().includes(texto) ||
      s.motivo.toLowerCase().includes(texto);
    const coincideEstado = !filtroEstado.value || s.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivas = computed(() => suspensiones.value.filter((s) => s.estado === 'activa').length);
const totalAnuladas = computed(() => suspensiones.value.filter((s) => s.estado === 'anulada').length);
const totalFinalizadas = computed(() => suspensiones.value.filter((s) => s.estado === 'finalizada').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Suspensiones Activas', valor: totalActivas.value, icono: 'bi-exclamation-octagon', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Suspensiones Finalizadas', valor: totalFinalizadas.value, icono: 'bi-check2-circle', clase: 'bg-info-subtle text-info-emphasis' },
  { etiqueta: 'Suspensiones Anuladas', valor: totalAnuladas.value, icono: 'bi-slash-circle', clase: 'bg-secondary-subtle text-secondary' },
  { etiqueta: 'Total de Suspensiones', valor: suspensiones.value.length, icono: 'bi-clipboard-data', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearSuspension');
}

function abrirEdicion(suspension: Suspension) {
  errorEdicion.value = null;
  suspensionSeleccionada.value = suspension;
  abrirModal('modalEditarSuspension');
}

async function onGuardarSuspension(datos: DatosNuevaSuspension) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/suspensiones', datos);
    refCrearSuspension.value?.cerrar();
    await cargarSuspensiones();
    refAvisoExito.value?.mostrar('Suspensión creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la suspensión';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarSuspension(datos: DatosEdicionSuspension) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/suspensiones/${datos.id_suspension}`, {
      motivo: datos.motivo,
      fecha_inicio: datos.fecha_inicio,
      fecha_fin: datos.fecha_fin,
      observaciones: datos.observaciones,
    });
    refEditarSuspension.value?.cerrar();
    await cargarSuspensiones();
    refAvisoExito.value?.mostrar('Suspensión actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la suspensión';
  } finally {
    guardandoEdicion.value = false;
  }
}

const refModalReporteSuspension = ref<InstanceType<typeof ModalReporteSuspension> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteSuspensiones(filtros: FiltrosReporteSuspension) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/suspensiones/reportes/periodo', {
      params: {
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `suspensiones-periodo-${filtros.fechaInicio}_a_${filtros.fechaFin}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteSuspension.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}

// Una suspensión anulada no se reactiva: si la anulación fue un error se crea una nueva.
function solicitarAnulacionSuspension(suspension: Suspension) {
  errorAnulacion.value = null;
  suspensionParaAnular.value = suspension;
  abrirModal('modalConfirmarAnularSuspension');
}

// El backend exige el motivo y lo guarda en la bitácora. Viaja como motivo_bitacora porque
// `motivo` ya es la razón de la suspensión.
async function confirmarAnulacionSuspension(datos: { motivo: string }) {
  if (!suspensionParaAnular.value) {
    return;
  }
  confirmandoAnulacion.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/suspensiones/${suspensionParaAnular.value.id_suspension}/anular`, {
      motivo_bitacora: datos.motivo,
    });
    await cargarSuspensiones();
    refConfirmarAnulacion.value?.cerrar();
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular la suspensión';
  } finally {
    confirmandoAnulacion.value = false;
  }
}

// --- Motivo de anulación de la suspensión ---
const suspensionSeleccionadaHistorial = ref<Suspension | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

async function abrirHistorialAnulacion(suspension: Suspension) {
  suspensionSeleccionadaHistorial.value = suspension;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionSuspension');

  try {
    const response = await api.get(`/suspensiones/${suspension.id_suspension}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err: any) {
    errorHistorialAnulacion.value =
      err.response?.data?.message ?? 'No se pudo cargar el motivo de anulación de esta suspensión';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-suspensiones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Suspensiones</h1>
        <p class="text-secondary mb-0">Registrar, modificar y anular las suspensiones de los alumnos.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('suspensiones', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por alumno o motivo…" anchoMaximo="320px" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activa">Activas</option>
            <option value="finalizada">Finalizadas</option>
            <option value="anulada">Anuladas</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('suspensiones', 'reporte-suspensiones')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteSuspension')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('suspensiones', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nueva Suspensión
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('suspensiones', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de suspensiones.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="suspensionesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="5"
        nombre-entidad-plural="suspensiones"
        :total-sin-filtrar="suspensiones.length"
        :total-activos="totalActivas"
        :total-inactivos="totalAnuladas + totalFinalizadas"
        etiqueta-activos="Activas"
        etiqueta-inactivos="No vigentes"
      >
        <template #encabezado>
          <tr>
            <th>Alumno</th>
            <th>Motivo</th>
            <th>Fecha Inicio</th>
            <th>Fecha Fin</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: suspension }">
          <tr>
            <td>
              <div class="fw-semibold text-dark">{{ suspension.nombre }} {{ suspension.apellido }}</div>
              <div class="small text-secondary">{{ suspension.id_alumno }}</div>
            </td>
            <td>{{ suspension.motivo }}</td>
            <td>{{ formatearFecha(suspension.fecha_inicio ?? '') || '—' }}</td>
            <td>{{ formatearFecha(suspension.fecha_fin?? '') || '—' }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-danger-subtle text-danger': suspension.estado === 'activa',
                  'bg-info-subtle text-info-emphasis': suspension.estado === 'finalizada',
                  'bg-secondary-subtle text-secondary': suspension.estado === 'anulada',
                }"
              >
                {{ suspension.estado === 'activa' ? 'ACTIVA' : suspension.estado === 'finalizada' ? 'FINALIZADA' : 'ANULADA' }}
              </span>
            </td>
            <td class="text-center">
              <div v-if="suspension.estado !== 'finalizada'" class="btn-group" role="group">
                <button
                  v-if="suspension.estado === 'anulada' && permisosService.puede('suspensiones', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirHistorialAnulacion(suspension)"
                >
                  <i class="bi bi-info-circle"></i>
                </button>
                <button
                  v-if="permisosService.puede('suspensiones', 'editar') && suspension.estado === 'activa'"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(suspension)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="suspension.estado === 'activa' && permisosService.puede('suspensiones', 'anular')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="solicitarAnulacionSuspension(suspension)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </div>
              <span v-else class="text-secondary small">—</span>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearSuspension
      ref="refCrearSuspension"
      :catalogo-alumnos="catalogoAlumnos"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarSuspension"
    />

    <EditarSuspension
      ref="refEditarSuspension"
      :suspension="suspensionSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarSuspension"
    />

    <ModalAnularConMotivo
      id="modalConfirmarAnularSuspension"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Suspensión"
      texto-anular="Anular"
      placeholder-motivo="Ej. la suspensión se registró por error"
      ayuda-motivo="Queda registro de este motivo y de quién anuló la suspensión."
      :guardando="confirmandoAnulacion"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacionSuspension"
    >
      <p v-if="suspensionParaAnular" class="mb-0">
        ¿Deseas anular la suspensión de
        <strong>{{ suspensionParaAnular.nombre }} {{ suspensionParaAnular.apellido }}</strong
        >? Esta acción no se puede deshacer; si fue un error, deberás crear una nueva suspensión.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionSuspension"
      titulo="Motivo de Anulación de la Suspensión"
      :descripcion="suspensionSeleccionadaHistorial ? `${suspensionSeleccionadaHistorial.nombre} ${suspensionSeleccionadaHistorial.apellido}` : null"
      texto-sin-motivo="Esta suspensión no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <ModalReporteSuspension
      ref="refModalReporteSuspension"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteSuspensiones"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-suspensiones {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-suspensiones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-suspensiones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-suspensiones .form-control:focus,
.pagina-suspensiones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-suspensiones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
