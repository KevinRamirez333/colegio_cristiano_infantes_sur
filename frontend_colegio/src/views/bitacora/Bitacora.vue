<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListadoServidor from '@/components/tablas/TablaListadoServidor.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import DetalleBitacora from './DetalleBitacora.vue';
import { CLASE_ACCION, ETIQUETA_ACCION } from './presentacion';
import type { FiltrosBitacora, PaginaBitacora, RegistroBitacora, TotalesPorAccion } from './tipos';
import { abrirModal } from '@/utils/modal';
import { formatearFechaHora } from '@/utils/formatearFecha';
import { crearListadoPaginado } from '@/utils/listadoPaginado';

const REGISTROS_POR_PAGINA = 25;

const registros = ref<RegistroBitacora[]>([]);
const total = ref(0);
const totalesPorAccion = ref<TotalesPorAccion>({ INSERT: 0, UPDATE: 0, DELETE: 0, ANULACION: 0 });
const procesos = ref<string[]>([]);

const filtros = reactive<FiltrosBitacora>({
  texto: '',
  proceso: '',
  accion: '',
  fecha_desde: '',
  fecha_hasta: '',
});

const { paginaActual, cargando, error, cargar: cargarBitacora, cambiarPagina } = crearListadoPaginado({
  consultar: async (pagina) => {
    const params: Record<string, string | number> = {
      pagina,
      por_pagina: REGISTROS_POR_PAGINA,
    };
    if (filtros.texto.trim()) params.texto = filtros.texto.trim();
    if (filtros.proceso) params.proceso = filtros.proceso;
    if (filtros.accion) params.accion = filtros.accion;
    if (filtros.fecha_desde) params.fecha_desde = filtros.fecha_desde;
    if (filtros.fecha_hasta) params.fecha_hasta = filtros.fecha_hasta;

    const response = await api.get<PaginaBitacora>('/bitacora', { params });
    return response.data;
  },
  alRecibir: (pagina) => {
    registros.value = pagina.registros;
    total.value = pagina.total;
    totalesPorAccion.value = pagina.totales_por_accion;
  },
  mensajeError: 'No se pudo cargar la bitácora',
  filtroTexto: () => filtros.texto,
  filtrosInmediatos: () => [filtros.proceso, filtros.accion, filtros.fecha_desde, filtros.fecha_hasta],
});

async function cargarProcesos() {
  try {
    const response = await api.get<string[]>('/bitacora/procesos');
    procesos.value = response.data;
  } catch (err) {
    // El filtro por proceso es opcional: si falla, la bitácora sigue siendo consultable.
    procesos.value = [];
  }
}

onMounted(() => {
  if (permisosService.puede('bitacora', 'ver')) {
    cargarProcesos();
    cargarBitacora();
  }
});

const hayFiltros = computed(() =>
  Boolean(filtros.texto || filtros.proceso || filtros.accion || filtros.fecha_desde || filtros.fecha_hasta),
);

function limpiarFiltros() {
  filtros.texto = '';
  filtros.proceso = '';
  filtros.accion = '';
  filtros.fecha_desde = '';
  filtros.fecha_hasta = '';
}

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Creaciones', valor: totalesPorAccion.value.INSERT, icono: 'bi-plus-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Modificaciones', valor: totalesPorAccion.value.UPDATE, icono: 'bi-pencil-square', clase: 'bg-warning-subtle text-warning-emphasis' },
  { etiqueta: 'Eliminaciones', valor: totalesPorAccion.value.DELETE, icono: 'bi-trash', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Anulaciones', valor: totalesPorAccion.value.ANULACION, icono: 'bi-slash-circle', clase: 'bg-secondary-subtle text-secondary-emphasis' },
]);

const registroSeleccionado = ref<RegistroBitacora | null>(null);

function abrirDetalle(registro: RegistroBitacora) {
  registroSeleccionado.value = registro;
  abrirModal('modalDetalleBitacora');
}
</script>

<template>
  <div class="pagina-bitacora min-vh-100 bg-light">
    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Bitácora del Sistema</h1>
        <p class="text-secondary mb-0">Consultar las acciones que los usuarios realizan en el sistema.</p>
      </div>

      <div v-if="permisosService.puede('bitacora', 'ver')" class="d-flex flex-wrap gap-2 mb-3">
        <CampoBusquedaTabla v-model="filtros.texto" placeholder="Buscar por usuario, registro o motivo…" />
        <select v-model="filtros.proceso" class="form-select" style="max-width: 220px">
          <option value="">Todos los procesos</option>
          <option v-for="proceso in procesos" :key="proceso" :value="proceso">{{ proceso }}</option>
        </select>
        <select v-model="filtros.accion" class="form-select" style="max-width: 180px">
          <option value="">Todas las acciones</option>
          <option v-for="(etiqueta, accion) in ETIQUETA_ACCION" :key="accion" :value="accion">{{ etiqueta }}</option>
        </select>
        <input v-model="filtros.fecha_desde" type="date" class="form-control" style="max-width: 170px" title="Desde" />
        <input v-model="filtros.fecha_hasta" type="date" class="form-control" style="max-width: 170px" title="Hasta" />
        <button v-if="hayFiltros" type="button" class="btn btn-outline-secondary" @click="limpiarFiltros">
          <i class="bi bi-x-lg me-1"></i>Limpiar filtros
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('bitacora', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver la bitácora.
      </div>

      <template v-else>
        <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

        <TablaListadoServidor
          :items="registros"
          :cargando="cargando"
          :cantidad-columnas="7"
          nombre-entidad-plural="registros"
          :total="total"
          :pagina-actual="paginaActual"
          :por-pagina="REGISTROS_POR_PAGINA"
          @cambiar-pagina="cambiarPagina"
        >
          <template #encabezado>
            <tr>
              <th>Fecha y Hora</th>
              <th>Usuario</th>
              <th>Proceso</th>
              <th>Acción</th>
              <th>Descripción / Registro</th>
              <th>Motivo</th>
              <th class="text-center">Detalle</th>
            </tr>
          </template>
          <template #fila="{ item: registro }">
            <tr>
              <td class="text-nowrap">{{ formatearFechaHora(registro.creado_en) }}</td>
              <td class="fw-semibold text-dark">{{ registro.usuario }}</td>
              <td>{{ registro.proceso }}</td>
              <td>
                <span class="badge rounded-pill" :class="CLASE_ACCION[registro.accion]">
                  {{ ETIQUETA_ACCION[registro.accion] }}
                </span>
              </td>
              <td>
                <div>{{ registro.descripcion_resumen || '—' }}</div>
              </td>
              <td class="text-secondary small">{{ registro.motivo || '—' }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Ver detalle"
                  @click="abrirDetalle(registro)"
                >
                  <i class="bi bi-eye"></i>
                </button>
              </td>
            </tr>
          </template>
        </TablaListadoServidor>
      </template>
    </div>

    <DetalleBitacora :registro="registroSeleccionado" />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-bitacora {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-bitacora .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-bitacora .form-control:focus,
.pagina-bitacora .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-bitacora thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
