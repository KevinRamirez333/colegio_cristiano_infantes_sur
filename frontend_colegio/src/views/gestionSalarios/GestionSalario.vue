<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CrearSalario from './CrearSalario.vue';
import DetalleSalario from './DetalleSalario.vue';
import { NOMBRES_MESES } from '@/utils/meses';
import type { CicloEscolarOpcion, DatosNuevaPlanilla, Planilla, PlanillaConDetalle } from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';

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

onMounted(() => {
  if (permisosService.puede('salarios', 'ver')) {
    cargarPlanillas();
  }
  if (permisosService.puede('salarios', 'crear')) {
    cargarCiclos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const refCrearSalario = ref<InstanceType<typeof CrearSalario> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);

const planillaDetalle = ref<PlanillaConDetalle | null>(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const planillasFiltradas = computed(() =>
  planillas.value.filter((p) => {
    const texto = `${NOMBRES_MESES[p.mes - 1]} ${p.anio}`.toLowerCase();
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

  if (!datos.id_ciclo || !datos.mes || !datos.anio || !datos.fecha_pago) {
    errorCreacion.value = 'Completa el ciclo escolar, el mes y la fecha de pago';
    return;
  }

  guardandoCreacion.value = true;

  try {
    await api.post('/planillas', {
      id_ciclo: datos.id_ciclo,
      mes: datos.mes,
      anio: datos.anio,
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

async function alternarEstadoPlanilla(planilla: Planilla) {
  idCambiandoEstado.value = planilla.id_planilla;
  error.value = '';

  try {
    const activo = planilla.estado !== 'activo';
    await api.patch(`/planillas/${planilla.id_planilla}/estado`, { activo });
    await cargarPlanillas();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado de la planilla';
  } finally {
    idCambiandoEstado.value = null;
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
          <div class="input-group" style="max-width: 280px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por mes o año…"
            />
          </div>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activas</option>
            <option value="inactivo">Anuladas</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('salarios', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirModal('modalCrearSalario')"
        >
          <i class="bi bi-plus-lg me-1"></i>Generar Planilla
        </button>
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
        :cantidad-columnas="5"
        nombre-entidad-plural="planillas"
        :total-sin-filtrar="planillas.length"
        :total-activos="totalActivas"
        :total-inactivos="totalInactivas"
      >
        <template #encabezado>
          <tr>
            <th>Mes</th>
            <th>Año</th>
            <th>Fecha de Pago</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: planilla }">
          <tr>
            <td class="fw-semibold text-dark">{{ NOMBRES_MESES[planilla.mes - 1] }}</td>
            <td>{{ planilla.anio }}</td>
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
                  v-if="permisosService.puede('salarios', planilla.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="planilla.estado === 'activo' ? 'Anular' : 'Reactivar'"
                  :disabled="idCambiandoEstado === planilla.id_planilla"
                  @click="alternarEstadoPlanilla(planilla)"
                >
                  <i class="bi" :class="planilla.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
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
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarSalario"
    />

    <DetalleSalario :planilla="planillaDetalle" :cargando="cargandoDetalle" :error="errorDetalle" />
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
