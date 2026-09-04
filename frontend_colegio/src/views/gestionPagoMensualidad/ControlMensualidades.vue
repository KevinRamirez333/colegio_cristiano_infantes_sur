<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import { formatearFecha } from '@/utils/formatearFecha';
import { NOMBRES_MESES } from '@/utils/meses';
import type { CicloOpcion, ControlMensualidadFila, GradoCatalogo, SeccionOpcion } from './tipos';

const MODULO = 'Control-Mensualidades';

const ciclos = ref<CicloOpcion[]>([]);
async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch {
    ciclos.value = [];
  }
}
const cicloActivoTexto = computed(() => {
  const activo = ciclos.value.find((c) => c.estado === 'activo');
  return activo ? activo.descripcion || String(activo.anio) : 'No hay un ciclo activo';
});

const grados = ref<GradoCatalogo[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados');
    grados.value = response.data.filter((g: GradoCatalogo) => g.estado === 'activo');
  } catch {
    grados.value = [];
  }
}

const secciones = ref<SeccionOpcion[]>([]);
async function cargarSecciones() {
  try {
    const response = await api.get('/secciones');
    secciones.value = response.data.filter((s: SeccionOpcion) => s.estado === 'activo');
  } catch {
    secciones.value = [];
  }
}

const hoy = new Date();
const mesElegido = ref<number>(hoy.getMonth() + 1);
const anioElegido = ref<number>(hoy.getFullYear());
const idGradoElegido = ref<number | null>(null);
const idSeccionElegida = ref<number | null>(null);

// Las secciones disponibles dependen del grado elegido; si se cambia de grado,
// la sección elegida deja de tener sentido y se limpia.
const seccionesDelGrado = computed(() =>
  idGradoElegido.value ? secciones.value.filter((s) => s.id_grado === idGradoElegido.value) : [],
);
watch(idGradoElegido, () => {
  idSeccionElegida.value = null;
});

const filas = ref<ControlMensualidadFila[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarControl() {
  if (!mesElegido.value || !anioElegido.value) return;
  cargando.value = true;
  error.value = '';
  try {
    const response = await api.get('/pagos-mensualidades/control', {
      params: {
        mes: mesElegido.value,
        anio: anioElegido.value,
        id_grado: idGradoElegido.value ?? undefined,
        id_seccion: idSeccionElegida.value ?? undefined,
      },
    });
    filas.value = response.data;
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cargar el control de mensualidades';
    filas.value = [];
  } finally {
    cargando.value = false;
  }
}

watch([mesElegido, anioElegido, idGradoElegido, idSeccionElegida], cargarControl);

onMounted(async () => {
  if (!permisosService.puede(MODULO, 'ver')) return;
  await Promise.all([cargarCiclos(), cargarGrados(), cargarSecciones()]);
  await cargarControl();
});

const busqueda = ref('');
const filasFiltradas = computed(() =>
  filas.value.filter((f) => f.alumno.toLowerCase().includes(busqueda.value.toLowerCase())),
);

const totalAlumnos = computed(() => filas.value.length);
const totalPagados = computed(() => filas.value.filter((f) => f.estado === 'pagado').length);
const totalPendientes = computed(() => filas.value.filter((f) => f.estado === 'pendiente').length);
const porcentajeCobranza = computed(() =>
  totalAlumnos.value === 0 ? 0 : Math.round((totalPagados.value / totalAlumnos.value) * 100),
);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Total de Alumnos', valor: totalAlumnos.value, icono: 'bi-people', clase: 'bg-warning-subtle text-warning-emphasis' },
  { etiqueta: 'Pagados', valor: totalPagados.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Pendientes', valor: totalPendientes.value, icono: 'bi-exclamation-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: '% de Cobranza', valor: porcentajeCobranza.value, icono: 'bi-graph-up', clase: 'bg-primary-subtle text-primary' },
]);

// Selector de año: no hay catálogo de años, se ofrece un rango simple alrededor
// del año actual (mismo criterio simple que ya prefiere el proyecto para este
// tipo de selector, ver feedback_soluciones_simples_ui).
const aniosDisponibles = computed(() => {
  const base = hoy.getFullYear();
  return [base - 1, base, base + 1];
});
</script>

<template>
  <div class="pagina-control-mensualidad min-vh-100 bg-light">
    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Control de Mensualidades</h1>
        <p class="text-secondary mb-0">
          Consultar qué alumnos ya pagaron la mensualidad de un mes y cuáles la tienen pendiente, por grado y sección.
        </p>
      </div>

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el control de mensualidades.
      </div>

      <template v-else>
        <AvisoError :mensaje="error" variante="pagina" />

        <div class="card shadow-sm mb-3">
          <div class="card-body d-flex flex-wrap gap-3 align-items-end">
            <div>
              <label class="etiqueta-campo form-label">Ciclo Escolar</label>
              <input type="text" class="form-control" :value="cicloActivoTexto" disabled style="min-width: 200px" />
            </div>
            <div>
              <label class="etiqueta-campo form-label">Mes</label>
              <select v-model.number="mesElegido" class="form-select">
                <option v-for="(nombreMes, indice) in NOMBRES_MESES" :key="indice" :value="indice + 1">
                  {{ nombreMes }}
                </option>
              </select>
            </div>
            <div>
              <label class="etiqueta-campo form-label">Año</label>
              <select v-model.number="anioElegido" class="form-select">
                <option v-for="anio in aniosDisponibles" :key="anio" :value="anio">{{ anio }}</option>
              </select>
            </div>
            <div>
              <label class="etiqueta-campo form-label">Grado</label>
              <select v-model.number="idGradoElegido" class="form-select">
                <option :value="null">Todos los grados</option>
                <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
                  {{ grado.nombre }}
                </option>
              </select>
            </div>
            <div>
              <label class="etiqueta-campo form-label">Sección</label>
              <select v-model.number="idSeccionElegida" class="form-select" :disabled="!idGradoElegido">
                <option :value="null">Todas las secciones</option>
                <option v-for="seccion in seccionesDelGrado" :key="seccion.id_seccion" :value="seccion.id_seccion">
                  {{ seccion.nombre }}
                </option>
              </select>
            </div>
            <div class="ms-auto">
              <CampoBusquedaTabla v-model="busqueda" placeholder="Buscar por alumno…" />
            </div>
          </div>
        </div>

        <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" :columnas-md="4" />

        <TablaListado
          :items="filasFiltradas"
          :cargando="cargando"
          :cantidad-columnas="7"
          nombre-entidad-plural="alumnos"
          :total-sin-filtrar="filas.length"
          :total-activos="totalPagados"
          :total-inactivos="totalPendientes"
          etiqueta-activos="Pagados"
          etiqueta-inactivos="Pendientes"
        >
          <template #encabezado>
            <tr>
              <th>Alumno</th>
              <th>Grado</th>
              <th>Sección</th>
              <th>Estado</th>
              <th class="text-end">Monto Pagado</th>
              <th>Fecha de Pago</th>
              <th class="text-center">Meses Pagados (Ciclo)</th>
            </tr>
          </template>
          <template #fila="{ item: fila }">
            <tr>
              <td class="fw-semibold text-dark">{{ fila.alumno }}</td>
              <td>{{ fila.grado }}</td>
              <td>{{ fila.seccion }}</td>
              <td>
                <span
                  class="badge rounded-pill"
                  :class="fila.estado === 'pagado' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
                >
                  {{ fila.estado === 'pagado' ? 'PAGADO' : 'PENDIENTE' }}
                </span>
              </td>
              <td class="text-end">{{ fila.monto_pagado !== null ? `Q${Number(fila.monto_pagado).toFixed(2)}` : '—' }}</td>
              <td>{{ fila.fecha ? formatearFecha(fila.fecha) : '—' }}</td>
              <td class="text-center">{{ fila.meses_pagados }}</td>
            </tr>
          </template>
        </TablaListado>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pagina-control-mensualidad {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pagina-control-mensualidad .form-control:focus,
.pagina-control-mensualidad .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-control-mensualidad thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
