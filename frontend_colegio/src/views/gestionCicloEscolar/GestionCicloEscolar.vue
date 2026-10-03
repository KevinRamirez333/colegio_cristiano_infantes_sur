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
import CrearCicloEscolar from './CrearCicloEscolar.vue';
import EditarCicloEscolar from './EditarCicloEscolar.vue';
import type { CicloEscolar, DatosEdicionCicloEscolar, DatosNuevoCicloEscolar } from './tipos';
import { abrirModal } from '@/utils/modal';
import { notificarCambioCicloActivo } from '@/utils/cicloActivoActualizado';

const ciclos = ref<CicloEscolar[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarCiclos() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/ciclo-escolar');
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
const cicloParaCerrar = ref<CicloEscolar | null>(null);
const refConfirmarCierre = ref<InstanceType<typeof ModalConfirmacion> | null>(null);
const confirmandoCierre = ref(false);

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

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Ciclos Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Ciclos Cerrados', valor: totalCerrados.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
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

async function onEditarCicloEscolar(datos: DatosEdicionCicloEscolar) {
  errorEdicion.value = null;

  if (datos.fecha_inicio && datos.fecha_fin && datos.fecha_fin <= datos.fecha_inicio) {
    errorEdicion.value = 'La fecha de fin debe ser posterior a la fecha de inicio';
    return;
  }

  guardandoEdicion.value = true;

  try {
    await api.patch(`/ciclo-escolar/${datos.id_ciclo}`, {
      anio: datos.anio,
      descripcion: datos.descripcion || null,
      fecha_inicio: datos.fecha_inicio,
      fecha_fin: datos.fecha_fin,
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

// Si se reabre un ciclo estando otro activo, el backend cierra el otro automáticamente:
// se refresca el listado completo (no solo la fila) para reflejar el cambio en ambas filas.
async function alternarEstadoCiclo(ciclo: CicloEscolar) {
  idCambiandoEstado.value = ciclo.id_ciclo;
  error.value = '';

  try {
    const activo = ciclo.estado !== 'activo';
    await api.patch(`/ciclo-escolar/${ciclo.id_ciclo}/estado`, { activo });
    await cargarCiclos();
    // Avisa a menu.vue para que refresque el año que muestra en la barra superior
    // (ver utils/cicloActivoActualizado.ts): reabrir este cierra el otro automático.
    notificarCambioCicloActivo();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del ciclo escolar';
  } finally {
    idCambiandoEstado.value = null;
  }
}

// Reabrir un ciclo no pide confirmación (acción de bajo riesgo); cerrarlo
// sí, mismo criterio que gestionUsuarios.vue.
function solicitarCambioEstadoCiclo(ciclo: CicloEscolar) {
  if (ciclo.estado === 'activo') {
    cicloParaCerrar.value = ciclo;
    abrirModal('modalConfirmarCerrarCiclo');
    return;
  }
  alternarEstadoCiclo(ciclo);
}

async function confirmarCierreCiclo() {
  if (!cicloParaCerrar.value) {
    return;
  }
  confirmandoCierre.value = true;
  await alternarEstadoCiclo(cicloParaCerrar.value);
  confirmandoCierre.value = false;
  refConfirmarCierre.value?.cerrar();
}
</script>

<template>
  <div class="pagina-ciclos min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Ciclo Escolar</h1>
        <p class="text-secondary mb-0">Crear, modificar, cerrar y reabrir los ciclos escolares del colegio.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('Ciclo-Escolar', 'ver')" class="d-flex flex-wrap gap-2">
          <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por año o descripción…" />
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="cerrado">Cerrados</option>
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
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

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
            <td>{{ String(ciclo.fecha_inicio).slice(0, 10) }}</td>
            <td>{{ String(ciclo.fecha_fin).slice(0, 10) }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="ciclo.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ ciclo.estado === 'activo' ? 'ACTIVO' : 'CERRADO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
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
                  v-if="permisosService.puede('Ciclo-Escolar', ciclo.estado === 'activo' ? 'cerrar' : 'reabrir')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :disabled="idCambiandoEstado === ciclo.id_ciclo"
                  @click="solicitarCambioEstadoCiclo(ciclo)"
                >
                  <i class="bi" :class="ciclo.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                  {{ ciclo.estado === 'activo' ? 'Cerrar ciclo' : 'Reabrir ciclo' }}
                </button>
              </div>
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

    <ModalConfirmacion
      id="modalConfirmarCerrarCiclo"
      ref="refConfirmarCierre"
      icono="bi-slash-circle"
      titulo="Cerrar Ciclo Escolar"
      :mensaje="`¿Deseas cerrar el ciclo escolar &quot;${cicloParaCerrar?.anio ?? ''}&quot;? Podrás reabrirlo más adelante.`"
      texto-confirmar="Cerrar ciclo"
      texto-confirmando="Cerrando…"
      variante="peligro"
      :confirmando="confirmandoCierre"
      @confirmar="confirmarCierreCiclo"
    />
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
