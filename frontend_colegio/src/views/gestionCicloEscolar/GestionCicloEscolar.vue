<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import CrearCicloEscolar from './CrearCicloEscolar.vue';
import EditarCicloEscolar from './EditarCicloEscolar.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import ModalMotivoAnulacion from '@/components/modales/ModalMotivoAnulacion.vue';
import type { HistorialAnulacion } from '@/components/modales/tiposModales';
import HistorialFechaFinCicloEscolar from './HistorialFechaFinCicloEscolar.vue';
import type {
  CicloEscolar,
  DatosAnulacionCicloEscolar,
  DatosEdicionCicloEscolar,
  DatosNuevoCicloEscolar,
  HistorialFechaFinCiclo,
} from './tipos';
import { abrirModal } from '@/utils/modal';
import { notificarCambioCicloActivo } from '@/utils/cicloActivoActualizado';
import { formatearFecha } from '@/utils/formatearFecha';

const ciclos = ref<CicloEscolar[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarCiclos() {
  cargando.value = true;
  error.value = '';

  try {
    // /historico (no /ciclo-escolar): aquí sí se muestran los ciclos anulados.
    const response = await api.get('/ciclo-escolar/historico');
    ciclos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los ciclos escolares';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('Ciclo-Escolar', 'ver')) {
    cargarCiclos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const cicloSeleccionado = ref<CicloEscolar | null>(null);
const refCrearCicloEscolar = ref<InstanceType<typeof CrearCicloEscolar> | null>(null);
const refEditarCicloEscolar = ref<InstanceType<typeof EditarCicloEscolar> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
// Cerrar y reabrir comparten un solo modal: ambos exigen el motivo, que queda en la bitácora.
const cicloCambioEstado = ref<CicloEscolar | null>(null);
const refCambioEstado = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const cambiandoEstado = ref(false);
const errorCambioEstado = ref<string | null>(null);

const esCierre = computed(() => cicloCambioEstado.value?.estado === 'activo');

// Al reabrir un ciclo, el que esté activo se cierra solo: se avisa antes de confirmar.
const cicloQueSeCerraraAlReabrir = computed(() => {
  if (!cicloCambioEstado.value || esCierre.value) {
    return null;
  }
  const idReabierto = cicloCambioEstado.value.id_ciclo;
  return ciclos.value.find((c) => c.estado === 'activo' && c.id_ciclo !== idReabierto) ?? null;
});

const cicloAAnular = ref<CicloEscolar | null>(null);
const refAnularCicloEscolar = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const anulando = ref(false);
const errorAnular = ref<string | null>(null);

const cicloHistorialAnulacion = ref<CicloEscolar | null>(null);
const historialAnulacion = ref<HistorialAnulacion[]>([]);
const cargandoHistorialAnulacion = ref(false);
const errorHistorialAnulacion = ref<string | null>(null);

const cicloHistorialFechaFin = ref<CicloEscolar | null>(null);
const historialFechaFin = ref<HistorialFechaFinCiclo[]>([]);
const cargandoHistorialFechaFin = ref(false);
const errorHistorialFechaFin = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const ciclosFiltrados = computed(() =>
  ciclos.value.filter((c) => {
    const texto = `${c.anio} ${c.descripcion ?? ''}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || c.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => ciclos.value.filter((c) => c.estado === 'activo').length);
const totalCerrados = computed(() => ciclos.value.filter((c) => c.estado === 'cerrado').length);
const totalAnulados = computed(() => ciclos.value.filter((c) => c.estado === 'anulado').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Ciclos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Ciclos Cerrados', valor: totalCerrados.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Ciclos Anulados', valor: totalAnulados.value, icono: 'bi-x-octagon', clase: 'bg-secondary-subtle text-secondary' },
  { etiqueta: 'Total de Ciclos', valor: ciclos.value.length, icono: 'bi-calendar-range', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirEdicion(ciclo: CicloEscolar) {
  cicloSeleccionado.value = ciclo;
  abrirModal('modalEditarCicloEscolar');
}

async function onGuardarCicloEscolar(datos: DatosNuevoCicloEscolar) {
  errorCreacion.value = null;

  if (datos.fecha_inicio && datos.fecha_fin && datos.fecha_fin <= datos.fecha_inicio) {
    errorCreacion.value = 'La fecha de fin debe ser posterior a la fecha de inicio';
    return;
  }

  guardandoCreacion.value = true;

  try {
    await api.post('/ciclo-escolar', {
      anio: datos.anio,
      descripcion: datos.descripcion || null,
      fecha_inicio: datos.fecha_inicio,
      fecha_fin: datos.fecha_fin,
    });
    refCrearCicloEscolar.value?.cerrar();
    await cargarCiclos();
    refAvisoExito.value?.mostrar('Ciclo escolar creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el ciclo escolar';
  } finally {
    guardandoCreacion.value = false;
  }
}

// El año y la fecha de inicio no se editan (ver EditarCicloEscolar.vue), así que no se
// envían; el backend valida que la fecha de fin sea posterior a la de inicio. El motivo
// solo va si cambió la fecha de fin: el backend lo exige y deja bitácora.
async function onEditarCicloEscolar(datos: DatosEdicionCicloEscolar) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/ciclo-escolar/${datos.id_ciclo}`, {
      descripcion: datos.descripcion || null,
      fecha_fin: datos.fecha_fin,
      motivo: datos.motivo,
    });
    refEditarCicloEscolar.value?.cerrar();
    await cargarCiclos();
    refAvisoExito.value?.mostrar('Ciclo escolar actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el ciclo escolar';
  } finally {
    guardandoEdicion.value = false;
  }
}

function solicitarCambioEstadoCiclo(ciclo: CicloEscolar) {
  errorCambioEstado.value = null;
  cicloCambioEstado.value = ciclo;
  abrirModal('modalCambiarEstadoCiclo');
}

// Si se reabre un ciclo estando otro activo, el backend cierra el otro automáticamente (con el
// mismo motivo): se refresca el listado completo (no solo la fila) para reflejar ambos cambios.
async function confirmarCambioEstadoCiclo(datos: { motivo: string }) {
  if (!cicloCambioEstado.value) {
    return;
  }
  const ciclo = cicloCambioEstado.value;
  cambiandoEstado.value = true;
  errorCambioEstado.value = null;

  try {
    await api.patch(`/ciclo-escolar/${ciclo.id_ciclo}/estado`, {
      activo: ciclo.estado !== 'activo',
      motivo: datos.motivo,
    });
    await cargarCiclos();
    // Avisa a menu.vue para que refresque el año que muestra en la barra superior
    // (ver utils/cicloActivoActualizado.ts): reabrir este cierra el otro automático.
    notificarCambioCicloActivo();
    refCambioEstado.value?.cerrar();
  } catch (err: any) {
    errorCambioEstado.value = err.response?.data?.message ?? 'No se pudo cambiar el estado del ciclo escolar';
  } finally {
    cambiandoEstado.value = false;
  }
}

function abrirAnular(ciclo: CicloEscolar) {
  errorAnular.value = null;
  cicloAAnular.value = ciclo;
  abrirModal('modalAnularCicloEscolar');
}

// Solo se envía el motivo: la fecha y hora de la anulación las sella el servidor. Si el
// ciclo aún tiene información vigente, el backend responde con el detalle y se muestra
// dentro del modal.
async function onConfirmarAnular(datos: DatosAnulacionCicloEscolar) {
  if (!cicloAAnular.value) {
    return;
  }
  errorAnular.value = null;
  anulando.value = true;

  try {
    await api.patch(`/ciclo-escolar/${cicloAAnular.value.id_ciclo}/anular`, { motivo: datos.motivo });
    refAnularCicloEscolar.value?.cerrar();
    await cargarCiclos();
    // Si se anuló el ciclo activo, el menú debe dejar de mostrar su año (ver
    // utils/cicloActivoActualizado.ts).
    notificarCambioCicloActivo();
    refAvisoExito.value?.mostrar('Ciclo escolar anulado correctamente');
  } catch (err: any) {
    errorAnular.value = err.response?.data?.message ?? 'No se pudo anular el ciclo escolar';
  } finally {
    anulando.value = false;
  }
}

async function abrirHistorialAnulacion(ciclo: CicloEscolar) {
  cicloHistorialAnulacion.value = ciclo;
  historialAnulacion.value = [];
  errorHistorialAnulacion.value = null;
  cargandoHistorialAnulacion.value = true;
  abrirModal('modalHistorialAnulacionCicloEscolar');

  try {
    const response = await api.get(`/ciclo-escolar/${ciclo.id_ciclo}/historial-anulacion`);
    historialAnulacion.value = response.data;
  } catch (err: any) {
    errorHistorialAnulacion.value =
      err.response?.data?.message ?? 'No se pudo cargar el motivo de anulación de este ciclo escolar';
  } finally {
    cargandoHistorialAnulacion.value = false;
  }
}

async function abrirHistorialFechaFin(ciclo: CicloEscolar) {
  cicloHistorialFechaFin.value = ciclo;
  historialFechaFin.value = [];
  errorHistorialFechaFin.value = null;
  cargandoHistorialFechaFin.value = true;
  abrirModal('modalHistorialFechaFinCicloEscolar');

  try {
    const response = await api.get(`/ciclo-escolar/${ciclo.id_ciclo}/historial-fecha-fin`);
    historialFechaFin.value = response.data;
  } catch (err: any) {
    errorHistorialFechaFin.value =
      err.response?.data?.message ?? 'No se pudo cargar el historial de la fecha de fin de este ciclo escolar';
  } finally {
    cargandoHistorialFechaFin.value = false;
  }
}
</script>

<template>
  <div class="pagina-ciclos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Ciclo Escolar</h1>
        <p class="text-secondary mb-0">Crear, modificar, cerrar, reabrir y anular los ciclos escolares del colegio.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('Ciclo-Escolar', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por año o descripción…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="cerrado">Cerrados</option>
            <option value="anulado">Anulados</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('Ciclo-Escolar', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirModal('modalCrearCicloEscolar')"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo ciclo escolar
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('Ciclo-Escolar', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de ciclos escolares.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

      <TablaListado
        :items="ciclosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="ciclos escolares"
        :total-sin-filtrar="ciclos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalCerrados"
      >
        <template #encabezado>
          <tr>
            <th>Año</th>
            <th>Descripción</th>
            <th>Fecha Inicio</th>
            <th>Fecha Fin</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: ciclo }">
          <tr>
            <td class="fw-semibold text-dark">{{ ciclo.anio }}</td>
            <td>{{ ciclo.descripcion || '—' }}</td>
            <td>{{ formatearFecha(ciclo.fecha_inicio) }}</td>
            <td>{{ formatearFecha(ciclo.fecha_fin) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="{
                  'bg-success-subtle text-success': ciclo.estado === 'activo',
                  'bg-danger-subtle text-danger': ciclo.estado === 'cerrado',
                  'bg-secondary-subtle text-secondary': ciclo.estado === 'anulado',
                }"
              >
                {{ ciclo.estado.toUpperCase() }}
              </span>
            </td>
            <td class="text-center">
              <!-- Un ciclo anulado es terminal: solo se puede consultar el motivo. -->
              <div v-if="ciclo.estado !== 'anulado'" class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('Ciclo-Escolar', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(ciclo)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('Ciclo-Escolar', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Historial de la fecha de fin"
                  @click="abrirHistorialFechaFin(ciclo)"
                >
                  <i class="bi bi-clock-history"></i>
                </button>
                <button
                  v-if="permisosService.puede('Ciclo-Escolar', ciclo.estado === 'activo' ? 'cerrar' : 'reabrir')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :disabled="idCambiandoEstado === ciclo.id_ciclo"
                  @click="solicitarCambioEstadoCiclo(ciclo)"
                >
                  <i class="bi" :class="ciclo.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                  {{ ciclo.estado === 'activo' ? 'Cerrar ciclo' : 'Reabrir ciclo' }}
                </button>
                <button
                  v-if="permisosService.puede('Ciclo-Escolar', 'anular')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Anular"
                  @click="abrirAnular(ciclo)"
                >
                  <i class="bi bi-x-octagon"></i>
                </button>
              </div>
              <button
                v-else-if="permisosService.puede('Ciclo-Escolar', 'ver')"
                type="button"
                class="btn btn-sm btn-outline-secondary"
                title="Ver motivo de anulación"
                @click="abrirHistorialAnulacion(ciclo)"
              >
                <i class="bi bi-info-circle"></i> Ver motivo
              </button>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearCicloEscolar
      ref="refCrearCicloEscolar"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarCicloEscolar"
    />

    <EditarCicloEscolar
      ref="refEditarCicloEscolar"
      :ciclo="cicloSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarCicloEscolar"
    />

    <ModalAnularConMotivo
      id="modalAnularCicloEscolar"
      ref="refAnularCicloEscolar"
      titulo="Anular Ciclo Escolar"
      texto-anular="Anular Ciclo"
      placeholder-motivo="Ej. creado por error tipográfico en el año"
      ayuda-motivo="Queda registro de este motivo y quién anuló el ciclo."
      :guardando="anulando"
      :error="errorAnular"
      @confirmar="onConfirmarAnular"
    >
      <p v-if="cicloAAnular" class="mb-0">
        ¿Confirmas anular el ciclo escolar <strong>{{ cicloAAnular.anio }}</strong
        >? Esta acción no se puede deshacer: un ciclo anulado no se puede reactivar y habrá que crear otro. Solo
        se puede anular si no tiene información vigente (pagos, egresos, planillas, inscripciones, etc.); si la
        tiene, primero anula esos registros desde su módulo.
      </p>
    </ModalAnularConMotivo>

    <ModalMotivoAnulacion
      id="modalHistorialAnulacionCicloEscolar"
      titulo="Motivo de Anulación del Ciclo Escolar"
      :descripcion="cicloHistorialAnulacion ? `Ciclo escolar ${cicloHistorialAnulacion.anio}` : null"
      texto-sin-motivo="Este ciclo escolar no tiene un motivo de anulación registrado."
      :historial="historialAnulacion"
      :cargando="cargandoHistorialAnulacion"
      :error="errorHistorialAnulacion"
    />

    <HistorialFechaFinCicloEscolar
      :ciclo="cicloHistorialFechaFin ? `Ciclo escolar ${cicloHistorialFechaFin.anio}` : null"
      :historial="historialFechaFin"
      :cargando="cargandoHistorialFechaFin"
      :error="errorHistorialFechaFin"
    />

    <ModalAnularConMotivo
      id="modalCambiarEstadoCiclo"
      ref="refCambioEstado"
      :icono="esCierre ? 'bi-slash-circle' : 'bi-check-circle'"
      :titulo="esCierre ? 'Cerrar Ciclo Escolar' : 'Reabrir Ciclo Escolar'"
      :texto-anular="esCierre ? 'Cerrar ciclo' : 'Reabrir ciclo'"
      :texto-procesando="esCierre ? 'Cerrando…' : 'Reabriendo…'"
      :etiqueta-motivo="esCierre ? 'Motivo del cierre' : 'Motivo de la reapertura'"
      :placeholder-motivo="esCierre ? 'Ej. terminó el año escolar' : 'Ej. hay pagos por corregir de este ciclo'"
      :ayuda-motivo="`Queda registro de este motivo y de quién ${esCierre ? 'cerró' : 'reabrió'} el ciclo.`"
      :guardando="cambiandoEstado"
      :error="errorCambioEstado"
      @confirmar="confirmarCambioEstadoCiclo"
    >
      <p v-if="cicloCambioEstado && esCierre" class="mb-0">
        ¿Deseas cerrar el ciclo escolar <strong>{{ cicloCambioEstado.anio }}</strong
        >? Podrás reabrirlo más adelante.
      </p>
      <template v-else-if="cicloCambioEstado">
        <p class="mb-2">
          ¿Deseas reabrir el ciclo escolar <strong>{{ cicloCambioEstado.anio }}</strong
          >?
        </p>
        <p v-if="cicloQueSeCerraraAlReabrir" class="mb-0 text-warning-emphasis">
          <i class="bi bi-exclamation-triangle me-1"></i>
          Solo puede haber un ciclo activo: el ciclo <strong>{{ cicloQueSeCerraraAlReabrir.anio }}</strong> se
          cerrará automáticamente con este mismo motivo.
        </p>
      </template>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-ciclos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-ciclos .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-ciclos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-ciclos .form-control:focus,
.pagina-ciclos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-ciclos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
