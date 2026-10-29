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
import CrearSeccion from './CrearSeccion.vue';
import EditarSeccion from './EditarSeccion.vue';
import type { Seccion, DatosEdicionSeccion, DatosNuevaSeccion } from './tipos';
import { abrirModal } from '@/utils/modal';

const secciones = ref<Seccion[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarSecciones() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/secciones');
    secciones.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar las secciones';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('secciones', 'ver')) {
    cargarSecciones();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const seccionSeleccionada = ref<Seccion | null>(null);
const refCrearSeccion = ref<InstanceType<typeof CrearSeccion> | null>(null);
const refEditarSeccion = ref<InstanceType<typeof EditarSeccion> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);
const seccionParaDesactivar = ref<Seccion | null>(null);
const refConfirmarDesactivacion = ref<InstanceType<typeof ModalAnularConMotivo> | null>(null);
const confirmandoDesactivacion = ref(false);
const errorDesactivacion = ref<string | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const seccionesFiltradas = computed(() =>
  secciones.value.filter((s) => {
    const coincideTexto = s.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || s.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => secciones.value.filter((s) => s.estado === 'activo').length);
const totalInactivos = computed(() => secciones.value.filter((s) => s.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Secciones Activas', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Secciones Inactivas', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Secciones', valor: secciones.value.length, icono: 'bi-columns-gap', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearSeccion');
}

function abrirEdicion(seccion: Seccion) {
  errorEdicion.value = null;
  seccionSeleccionada.value = seccion;
  abrirModal('modalEditarSeccion');
}

async function onGuardarSeccion(datos: DatosNuevaSeccion) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/secciones', {
      nombre: datos.nombre,
    });
    refCrearSeccion.value?.cerrar();
    await cargarSecciones();
    refAvisoExito.value?.mostrar('Sección creada correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar la sección';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarSeccion(datos: DatosEdicionSeccion) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/secciones/${datos.id_seccion}`, {
      nombre: datos.nombre,
    });
    refEditarSeccion.value?.cerrar();
    await cargarSecciones();
    refAvisoExito.value?.mostrar('Sección actualizada correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar la sección';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function activarSeccion(seccion: Seccion) {
  idCambiandoEstado.value = seccion.id_seccion;
  error.value = '';

  try {
    await api.patch(`/secciones/${seccion.id_seccion}/estado`, { activo: true });
    await cargarSecciones();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cambiar el estado de la sección';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reactivar una sección no pide confirmación ni motivo (acción de bajo riesgo); desactivarla
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoSeccion(seccion: Seccion) {
  if (seccion.estado === 'activo') {
    errorDesactivacion.value = null;
    seccionParaDesactivar.value = seccion;
    abrirModal('modalConfirmarDesactivarSeccion');
    return;
  }
  activarSeccion(seccion);
}

// El backend exige el motivo y lo guarda en la bitácora junto con la sección y la fecha.
async function confirmarDesactivacionSeccion(datos: { motivo: string }) {
  if (!seccionParaDesactivar.value) {
    return;
  }
  confirmandoDesactivacion.value = true;
  errorDesactivacion.value = null;
  try {
    await api.patch(`/secciones/${seccionParaDesactivar.value.id_seccion}/estado`, {
      activo: false,
      motivo: datos.motivo,
    });
    await cargarSecciones();
    refConfirmarDesactivacion.value?.cerrar();
  } catch (err: any) {
    errorDesactivacion.value = err.response?.data?.message ?? 'No se pudo desactivar la sección';
  } finally {
    confirmandoDesactivacion.value = false;
  }
}
</script>

<template>
  <div class="pagina-secciones min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Secciones</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar las secciones del catálogo maestro.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('secciones', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por nombre…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('secciones', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nueva Sección
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('secciones', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de secciones.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="seccionesFiltradas"
        :cargando="cargando"
        :cantidad-columnas="3"
        nombre-entidad-plural="secciones"
        :total-sin-filtrar="secciones.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: seccion }">
          <tr>
            <td class="fw-semibold text-dark">{{ seccion.nombre }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="seccion.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ seccion.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('secciones', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(seccion)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('secciones', seccion.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="seccion.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === seccion.id_seccion"
                  @click="solicitarCambioEstadoSeccion(seccion)"
                >
                  <i class="bi" :class="seccion.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearSeccion
      ref="refCrearSeccion"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarSeccion"
    />

    <EditarSeccion
      ref="refEditarSeccion"
      :seccion="seccionSeleccionada"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarSeccion"
    />

    <ModalAnularConMotivo
      id="modalConfirmarDesactivarSeccion"
      ref="refConfirmarDesactivacion"
      icono="bi-slash-circle"
      titulo="Desactivar Sección"
      texto-anular="Desactivar"
      texto-procesando="Desactivando…"
      etiqueta-motivo="Motivo de la desactivación"
      placeholder-motivo="Ej. ya no se usa esta sección"
      ayuda-motivo="Queda registro de este motivo y de quién desactivó la sección."
      :guardando="confirmandoDesactivacion"
      :error="errorDesactivacion"
      @confirmar="confirmarDesactivacionSeccion"
    >
      <p v-if="seccionParaDesactivar" class="mb-0">
        ¿Deseas desactivar la sección <strong>{{ seccionParaDesactivar.nombre }}</strong
        >? Podrás reactivarla más adelante.
      </p>
    </ModalAnularConMotivo>
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-secciones {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-secciones .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-secciones .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-secciones .form-control:focus,
.pagina-secciones .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-secciones thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
