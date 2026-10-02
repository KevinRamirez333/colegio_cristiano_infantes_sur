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
import GestionMateriasPorCatedratico from './GestionMateriasPorCatedratico.vue';
import type { Catedratico } from './tipos';
import { abrirModal } from '@/utils/modal';

const catedraticos = ref<Catedratico[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarCatedraticos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/catedraticos');
    catedraticos.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los catedráticos';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('catedraticos', 'ver')) {
    cargarCatedraticos();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const idCambiandoEstado = ref<number | null>(null);
const catedraticoParaDesactivar = ref<Catedratico | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoDesactivacion = ref(false);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);
const refGestionMaterias = ref<InstanceType<typeof GestionMateriasPorCatedratico> | null>(null);

function abrirCatedras(catedratico: Catedratico) {
  refGestionMaterias.value?.abrir(catedratico);
}

const catedraticosFiltrados = computed(() =>
  catedraticos.value.filter((c) => {
    const texto = `${c.nombre} ${c.apellido} ${c.dpi ?? ''} ${c.tipo} ${c.cargo}`.toLowerCase();
    const coincideTexto = texto.includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || c.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => catedraticos.value.filter((c) => c.estado === 'activo').length);
const totalInactivos = computed(() => catedraticos.value.filter((c) => c.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Catedráticos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Catedráticos Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Catedráticos', valor: catedraticos.value.length, icono: 'bi-mortarboard', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

async function alternarEstadoCatedratico(catedratico: Catedratico) {
  idCambiandoEstado.value = catedratico.id_empleado;
  error.value = '';

  try {
    const activo = catedratico.estado !== 'activo';
    await api.patch(`/catedraticos/${catedratico.id_empleado}/estado`, { activo });
    await cargarCatedraticos();
    refAvisoExito.value?.mostrar(activo ? 'Catedrático activado correctamente' : 'Catedrático desactivado correctamente');
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del catedrático';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar un catedrático no pide confirmación (acción de bajo riesgo); desactivarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoCatedratico(catedratico: Catedratico) {
  if (catedratico.estado === 'activo') {
    catedraticoParaDesactivar.value = catedratico;
    abrirModal('modalConfirmarDesactivarCatedratico');
    return;
  }
  alternarEstadoCatedratico(catedratico);
}

async function confirmarDesactivacionCatedratico() {
  if (!catedraticoParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  await alternarEstadoCatedratico(catedraticoParaDesactivar.value);
  confirmandoDesactivacion.value = false;
  refConfirmarDesactivacion.value?.cerrar();
}
</script>

<template>
  <div class="pagina-catedraticos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Catedráticos</h1>
        <p class="text-secondary mb-0">
          Activar o desactivar como catedráticos a los empleados cuyo cargo corresponde a esa función.
        </p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('catedraticos', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre, DPI, tipo o cargo…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('catedraticos', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de catedráticos.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="catedraticosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="catedráticos"
        :total-sin-filtrar="catedraticos.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre completo</th>
            <th>DPI</th>
            <th>Tipo</th>
            <th>Cargo</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: catedratico }">
          <tr>
            <td class="fw-semibold text-dark">{{ catedratico.nombre }} {{ catedratico.apellido }}</td>
            <td>{{ catedratico.dpi || '—' }}</td>
            <td>
              <span class="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle">
                {{ catedratico.tipo }}
              </span>
            </td>
            <td>{{ catedratico.cargo }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="catedratico.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ catedratico.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('asignaciones-docente', 'ver')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Cátedras asignadas"
                  @click="abrirCatedras(catedratico)"
                >
                  <i class="bi bi-easel"></i>
                </button>
                <button
                  v-if="permisosService.puede('catedraticos', catedratico.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="catedratico.estado === 'activo' ? 'Desactivar catedrático' : 'Activar catedrático'"
                  :disabled="idCambiandoEstado === catedratico.id_empleado"
                  @click="solicitarCambioEstadoCatedratico(catedratico)"
                >
                  <i class="bi" :class="catedratico.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <GestionMateriasPorCatedratico
      ref="refGestionMaterias"
      @exito="(mensaje) => refAvisoExito?.mostrar(mensaje)"
    />

    <ModalConfirmacion
      id="modalConfirmarDesactivarCatedratico"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Catedrático"
      :mensaje="`¿Deseas desactivar al catedrático &quot;${catedraticoParaDesactivar?.nombre ?? ''} ${catedraticoParaDesactivar?.apellido ?? ''}&quot;? Podrás reactivarlo más adelante.`"
      texto-confirmar="Desactivar"
      texto-confirmando="Desactivando…"
      variante="peligro"
      :confirmando="confirmandoDesactivacion"
      @confirmar="confirmarDesactivacionCatedratico"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-catedraticos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-catedraticos .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-catedraticos .form-control:focus,
.pagina-catedraticos .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-catedraticos thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
