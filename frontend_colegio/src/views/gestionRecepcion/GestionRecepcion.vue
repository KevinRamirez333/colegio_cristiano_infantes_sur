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
import CrearRecepcion from './CrearRecepcion.vue';
import EditarRecepcion from './EditarRecepcion.vue';
import CatedraticosDeRecepcion from './CatedraticosDeRecepcion.vue';
import DetalleCatedraticosAsignados from './DetalleCatedraticosAsignados.vue';
import ModalReporteRecepcion from './ModalReporteRecepcion.vue';
import type {
  CatedraticoDisponible,
  CicloDisponible,
  DatosAsignarCatedratico,
  DatosDesvincularCatedratico,
  DatosEdicionRecepcion,
  DatosNuevaRecepcion,
  DetalleRecepcion,
  FiltrosReporteRecepcion,
  RecepcionSemanal,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';

const recepciones = ref<RecepcionSemanal[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarRecepciones() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/recepciones');
    recepciones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las semanas de recepción';
  } finally {
    cargando.value = false;
  }
}

// Catálogo de ciclos escolares activos para los selects de Crear/Editar, cargado una
// sola vez al entrar a la pantalla (mismo criterio que empleadosDisponibles en
// gestionUsuarios.vue).
const ciclosDisponibles = ref<CicloDisponible[]>([]);

async function cargarCiclosDisponibles() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclosDisponibles.value = (response.data as CicloDisponible[]).filter((c) => c.estado === 'activo');
  } catch {
    ciclosDisponibles.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('recepcion', 'ver')) {
    cargarRecepciones();
  }
  cargarCiclosDisponibles();
  if (permisosService.puede('recepcion', 'gestionar-catedraticos')) {
    cargarCatalogoCatedraticos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const recepcionSeleccionada = ref<RecepcionSemanal | null>(null);
const refCrearRecepcion = ref<InstanceType<typeof CrearRecepcion> | null>(null);
const refEditarRecepcion = ref<InstanceType<typeof EditarRecepcion> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const recepcionParaAnular = ref<RecepcionSemanal | null>(null);
const refConfirmarAnulacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoAnulacion = ref(false);
const errorAnulacion = ref<string | null>(null);

// --- Motivo de anulación de la semana ---
const recepcionSeleccionadaHistorial = ref<RecepcionSemanal | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);
const recepcionParaCatedraticos = ref<RecepcionSemanal | null>(null);
const refCatedraticosDeRecepcion = ref<InstanceType<typeof CatedraticosDeRecepcion> | null>(null);
const catalogoCatedraticos = ref<CatedraticoDisponible[]>([]);
const catedraticosVinculados = ref<DetalleRecepcion[]>([]);
const cargandoCatedraticosVinculados = ref(false);
const guardandoCatedraticoVinculado = ref(false);
const idDesactivandoCatedratico = ref<number | null>(null);
const errorCatedraticosVinculados = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const recepcionesFiltradas = computed(() =>
  recepciones.value.filter((r) => {
    const texto = `${formatearFecha(r.semana_inicio)} ${formatearFecha(r.semana_fin)}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || r.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivas = computed(() => recepciones.value.filter((r) => r.estado === 'activo').length);
const totalFinalizadas = computed(() => recepciones.value.filter((r) => r.estado === 'finalizado').length);
const totalAnuladas = computed(() => recepciones.value.filter((r) => r.estado === 'anulado').length);

// Sin tarjeta de "Activas": a diferencia de otros catálogos, casi siempre hay
// como mucho una (o pocas) recepción vigente a la vez, así que ese conteo no
// aporta información útil (decisión del usuario).
const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Recepciones Finalizadas', valor: totalFinalizadas.value, icono: 'bi-check2-circle', clase: 'bg-info-subtle text-info-emphasis' },
  { etiqueta: 'Recepciones Anuladas', valor: totalAnuladas.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Recepciones', valor: recepciones.value.length, icono: 'bi-door-open', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearRecepcion');
}

function abrirEdicion(recepcion: RecepcionSemanal) {
  errorEdicion.value = null;
  recepcionSeleccionada.value = recepcion;
  abrirModal('modalEditarRecepcion');
}

async function onGuardarRecepcion(datos: DatosNuevaRecepcion) {
  errorCreacion.value = null;

  if (datos.semana_inicio && datos.semana_fin && datos.semana_fin <= datos.semana_inicio) {
    errorCreacion.value = 'La semana de fin debe ser posterior a la semana de inicio';
    return;
  }

  guardandoCreacion.value = true;

  try {
    const response = await api.post('/recepciones', {
      id_ciclo: datos.id_ciclo,
      semana_inicio: datos.semana_inicio,
      semana_fin: datos.semana_fin,
    });

    // La semana ya existe recién aquí (antes no tenía id_recepcion), así que los
    // catedráticos elegidos en el modal se asignan uno por uno reutilizando el mismo
    // PUT que usa CatedraticosDeRecepcion.vue, en vez de mandarlos en la creación.
    const idRecepcion = response.data.id_recepcion;
    for (const catedratico of datos.catedraticos) {
      await api.put(`/recepciones/${idRecepcion}/catedraticos/${catedratico.id_empleado}`, {
        turno: catedratico.turno,
      });
    }

    refCrearRecepcion.value?.cerrar();
    await cargarRecepciones();
    refAvisoExito.value?.mostrar('Semana de recepción creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la semana de recepción';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarRecepcion(datos: DatosEdicionRecepcion) {
  errorEdicion.value = null;

  if (datos.semana_inicio && datos.semana_fin && datos.semana_fin <= datos.semana_inicio) {
    errorEdicion.value = 'La semana de fin debe ser posterior a la semana de inicio';
    return;
  }

  guardandoEdicion.value = true;

  try {
    await api.patch(`/recepciones/${datos.id_recepcion}`, {
      id_ciclo: datos.id_ciclo,
      semana_inicio: datos.semana_inicio,
      semana_fin: datos.semana_fin,
    });
    refEditarRecepcion.value?.cerrar();
    await cargarRecepciones();
    refAvisoExito.value?.mostrar('Semana de recepción actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la semana de recepción';
  } finally {
    guardandoEdicion.value = false;
  }
}

// Anular es definitivo (no existe "activar" para esta entidad): si se anuló por
// error, se crea otra semana con las fechas correctas en vez de reactivar esta.
function solicitarAnulacionRecepcion(recepcion: RecepcionSemanal) {
  errorAnulacion.value = null;
  recepcionParaAnular.value = recepcion;
  abrirModal('modalConfirmarAnularRecepcion');
}

// El backend exige el motivo y lo guarda en la bitácora junto con la semana y la fecha.
async function confirmarAnulacionRecepcion(datos: { motivo: string }) {
  if (!recepcionParaAnular.value) {
    return;
  }
  confirmandoAnulacion.value = true;
  errorAnulacion.value = null;
  try {
    await api.patch(`/recepciones/${recepcionParaAnular.value.id_recepcion}/anular`, { motivo: datos.motivo });
    await cargarRecepciones();
    refConfirmarAnulacion.value?.cerrar();
    refAvisoExito.value?.mostrar('Semana de recepción anulada correctamente');
  } catch (err: any) {
    errorAnulacion.value = err.response?.data?.message ?? 'No se pudo anular la semana de recepción';
  } finally {
    confirmandoAnulacion.value = false;
  }
}

async function abrirHistorialAnulacion(recepcion: RecepcionSemanal) {
  recepcionSeleccionadaHistorial.value = recepcion;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionRecepcion');

  try {
    const response = await api.get(`/recepciones/${recepcion.id_recepcion}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err) {
    errorHistorialAnulacion.value = 'No se pudo cargar el motivo de anulación de esta semana';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}

function abrirCatedraticosDeRecepcion(recepcion: RecepcionSemanal) {
  errorCatedraticosVinculados.value = null;
  recepcionParaCatedraticos.value = recepcion;
  abrirModal('modalCatedraticosDeRecepcion');
  cargarCatedraticosVinculados(recepcion.id_recepcion);
}

const recepcionParaDetalleCatedraticos = ref<RecepcionSemanal | null>(null);
const catedraticosDetalle = ref<DetalleRecepcion[]>([]);
const cargandoDetalleCatedraticos = ref(false);
const errorDetalleCatedraticos = ref<string | null>(null);

function abrirDetalleCatedraticos(recepcion: RecepcionSemanal) {
  errorDetalleCatedraticos.value = null;
  recepcionParaDetalleCatedraticos.value = recepcion;
  abrirModal('modalDetalleCatedraticosAsignados');
  cargarDetalleCatedraticos(recepcion.id_recepcion);
}

async function cargarDetalleCatedraticos(idRecepcion: number) {
  cargandoDetalleCatedraticos.value = true;
  errorDetalleCatedraticos.value = null;

  try {
    const response = await api.get(`/recepciones/${idRecepcion}/catedraticos`);
    catedraticosDetalle.value = response.data;
  } catch (err) {
    errorDetalleCatedraticos.value = 'No se pudieron cargar los catedráticos asignados';
  } finally {
    cargandoDetalleCatedraticos.value = false;
  }
}

// Catálogo cargado una sola vez al entrar a la pantalla (ver onMounted): lo usan
// tanto CrearRecepcion.vue como CatedraticosDeRecepcion.vue, así que no hace falta
// repetir la petición cada vez que se abre un modal.
async function cargarCatalogoCatedraticos() {
  try {
    const response = await api.get('/catedraticos/selector');
    catalogoCatedraticos.value = response.data;
  } catch {
    catalogoCatedraticos.value = [];
  }
}

async function cargarCatedraticosVinculados(idRecepcion: number) {
  cargandoCatedraticosVinculados.value = true;
  errorCatedraticosVinculados.value = null;

  try {
    const response = await api.get(`/recepciones/${idRecepcion}/catedraticos`);
    catedraticosVinculados.value = response.data;
  } catch (err) {
    errorCatedraticosVinculados.value = 'No se pudieron cargar los catedráticos asignados';
  } finally {
    cargandoCatedraticosVinculados.value = false;
  }
}

async function onAsignarCatedratico(datos: DatosAsignarCatedratico) {
  errorCatedraticosVinculados.value = null;
  guardandoCatedraticoVinculado.value = true;

  try {
    await api.put(`/recepciones/${datos.id_recepcion}/catedraticos/${datos.id_empleado}`, {
      turno: datos.turno,
    });
    await cargarCatedraticosVinculados(datos.id_recepcion);
  } catch (err: any) {
    errorCatedraticosVinculados.value = err.response?.data?.message ?? 'No se pudo asignar el catedrático';
  } finally {
    guardandoCatedraticoVinculado.value = false;
  }
}

async function onDesvincularCatedratico(datos: DatosDesvincularCatedratico) {
  idDesactivandoCatedratico.value = datos.id_empleado;
  errorCatedraticosVinculados.value = null;

  try {
    await api.patch(`/recepciones/${datos.id_recepcion}/catedraticos/${datos.id_empleado}/estado`, {
      activo: false,
    });
    await cargarCatedraticosVinculados(datos.id_recepcion);
  } catch (err: any) {
    errorCatedraticosVinculados.value = err.response?.data?.message ?? 'No se pudo desvincular el catedrático';
  } finally {
    idDesactivandoCatedratico.value = null;
  }
}

const refModalReporteRecepcion = ref<InstanceType<typeof ModalReporteRecepcion> | null>(null);
const generandoReporte = ref(false);
const errorReporte = ref<string | null>(null);

async function generarReporteTurnos(filtros: FiltrosReporteRecepcion) {
  errorReporte.value = null;
  generandoReporte.value = true;

  try {
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/recepciones/reportes/turnos', {
      params: {
        idRecepcion: filtros.idRecepcion,
        fechaGeneracion,
      },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `turnos-recepcion-${formatearFecha(filtros.semanaInicio).replace(/\//g, '-')}_a_${formatearFecha(filtros.semanaFin).replace(/\//g, '-')}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteRecepcion.value?.cerrar();
  } catch (err) {
    errorReporte.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporte.value = false;
  }
}
</script>

<template>
  <div class="pagina-recepcion min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Recepción</h1>
        <p class="text-secondary mb-0">
          Crear semanas de recepción y asignar los catedráticos encargados de entrada, salida o ambos turnos.
        </p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('recepcion', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por semana…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activas</option>
            <option value="finalizado">Finalizadas</option>
            <option value="anulado">Anuladas</option>
          </select>
        </div>
        <div class="d-flex gap-2">
          <button
            v-if="permisosService.puede('recepcion', 'reporte-turnos')"
            type="button"
            class="btn btn-outline-primary"
            @click="abrirModal('modalReporteRecepcion')"
          >
            <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte
          </button>
          <button
            v-if="permisosService.puede('recepcion', 'crear')"
            type="button"
            class="btn btn-primary"
            @click="abrirCreacion"
          >
            <i class="bi bi-plus-lg me-1"></i>Nueva Semana
          </button>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('recepcion', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de semanas de recepción.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="recepcionesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="semanas de recepción"
        :total-sin-filtrar="recepciones.length"
        :total-activos="totalActivas"
        :total-inactivos="totalAnuladas + totalFinalizadas"
        etiqueta-activos="Activas"
        etiqueta-inactivos="No vigentes"
      >
        <template #encabezado>
          <tr>
            <th>Fecha</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: recepcion }">
          <tr>
            <td class="fw-semibold text-dark">{{ formatearFecha(recepcion.semana_inicio) }} - {{ formatearFecha(recepcion.semana_fin) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-success-subtle text-success': recepcion.estado === 'activo',
                  'bg-info-subtle text-info-emphasis': recepcion.estado === 'finalizado',
                  'bg-danger-subtle text-danger': recepcion.estado === 'anulado',
                }"
              >
                {{ recepcion.estado === 'activo' ? 'ACTIVA' : recepcion.estado === 'finalizado' ? 'FINALIZADA' : 'ANULADA' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <template v-if="recepcion.estado === 'activo'">
                  <button
                    v-if="permisosService.puede('recepcion', 'editar')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Editar"
                    @click="abrirEdicion(recepcion)"
                  >
                    <i class="bi bi-pencil"></i>
                  </button>
                  <button
                    v-if="permisosService.puede('recepcion', 'anular')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Anular"
                    @click="solicitarAnulacionRecepcion(recepcion)"
                  >
                    <i class="bi bi-slash-circle"></i>
                  </button>
                  <button
                    v-if="permisosService.puede('recepcion', 'gestionar-catedraticos')"
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    title="Catedráticos asignados"
                    @click="abrirCatedraticosDeRecepcion(recepcion)"
                  >
                    <i class="bi bi-people"></i>
                  </button>
                </template>
                <button
                  v-else-if="
                    (recepcion.estado === 'finalizado' || recepcion.estado === 'anulado') &&
                    permisosService.puede('recepcion', 'gestionar-catedraticos')
                  "
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="recepcion.estado === 'anulado' ? 'Detalle histórico' : 'Ver catedráticos asignados'"
                  @click="abrirDetalleCatedraticos(recepcion)"
                >
                  <i class="bi" :class="recepcion.estado === 'anulado' ? 'bi-clock-history' : 'bi-eye'"></i>
                </button>
                <span v-else-if="recepcion.estado !== 'anulado'" class="text-secondary small">—</span>
                <button
                  v-if="recepcion.estado === 'anulado' && permisosService.puede('recepcion', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver motivo de anulación"
                  @click="abrirHistorialAnulacion(recepcion)"
                >
                  <i class="bi bi-chat-left-text"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearRecepcion
      ref="refCrearRecepcion"
      :ciclos="ciclosDisponibles"
      :catalogo-catedraticos="catalogoCatedraticos"
      :puede-asignar-catedraticos="permisosService.puede('recepcion', 'gestionar-catedraticos')"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarRecepcion"
    />

    <EditarRecepcion
      ref="refEditarRecepcion"
      :recepcion="recepcionSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarRecepcion"
    />

    <CatedraticosDeRecepcion
      ref="refCatedraticosDeRecepcion"
      :recepcion="recepcionParaCatedraticos"
      :catalogo="catalogoCatedraticos"
      :vinculados="catedraticosVinculados"
      :cargando="cargandoCatedraticosVinculados"
      :guardando="guardandoCatedraticoVinculado"
      :id-desactivando="idDesactivandoCatedratico"
      :error="errorCatedraticosVinculados"
      @asignar="onAsignarCatedratico"
      @desactivar="onDesvincularCatedratico"
    />

    <DetalleCatedraticosAsignados
      :recepcion="recepcionParaDetalleCatedraticos"
      :vinculados="catedraticosDetalle"
      :cargando="cargandoDetalleCatedraticos"
      :error="errorDetalleCatedraticos"
    />

    <ModalAnularConMotivo
      id="modalConfirmarAnularRecepcion"
      ref="refConfirmarAnulacion"
      icono="bi-slash-circle"
      titulo="Anular Semana de Recepción"
      texto-anular="Anular"
      placeholder-motivo="Ej. se creó con las fechas equivocadas"
      ayuda-motivo="Queda registro de este motivo y de quién anuló la semana."
      :guardando="confirmandoAnulacion"
      :error="errorAnulacion"
      @confirmar="confirmarAnulacionRecepcion"
    >
      <p v-if="recepcionParaAnular" class="mb-0">
        ¿Deseas anular la semana de recepción del
        <strong
          >{{ formatearFecha(recepcionParaAnular.semana_inicio) }} al
          {{ formatearFecha(recepcionParaAnular.semana_fin) }}</strong
        >? Esta acción no se puede revertir; si fue un error, deberás crear otra semana con las fechas correctas.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionRecepcion"
      titulo="Motivo de Anulación de la Semana"
      :descripcion="recepcionSeleccionadaHistorial ? `${formatearFecha(recepcionSeleccionadaHistorial.semana_inicio)} al ${formatearFecha(recepcionSeleccionadaHistorial.semana_fin)}` : null"
      texto-sin-motivo="Esta semana no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <ModalReporteRecepcion
      ref="refModalReporteRecepcion"
      :recepciones="recepciones"
      :guardando="generandoReporte"
      :error="errorReporte"
      @generar="generarReporteTurnos"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-recepcion {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-recepcion .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-recepcion .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-recepcion .form-control:focus,
.pagina-recepcion .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-recepcion thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
