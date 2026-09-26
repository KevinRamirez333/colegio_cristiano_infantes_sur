<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CampoBusquedaTabla from '@/components/tablas/CampoBusquedaTabla.vue';
import ModalReporteSolvenciaMensualidad from './ModalReporteSolvenciaMensualidad.vue';
import { abrirModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { descargarBlob, extraerNombreArchivo, obtenerMensajeErrorDeBlob } from '@/utils/descargaBlob';
import { NOMBRES_MESES } from '@/utils/meses';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

// El colegio solo cobra mensualidad de enero a octubre (mismo rango que
// MESES_SOLVENCIA_MENSUALIDAD en pagoMensualidad.service.ts): no tiene sentido
// ofrecer noviembre/diciembre en este selector.
const MESES_MENSUALIDAD = NOMBRES_MESES.slice(0, 10);
import type {
  AlumnoOpcion,
  CicloOpcion,
  ControlMensualidadFila,
  FiltrosReporteSolvenciaMensualidad,
  GradoCatalogo,
  SeccionOpcion,
} from './tipos';

const MODULO = 'Control-Mensualidades';
// El reporte de solvencia por alumno es una acción del recibo de mensualidad, no del
// control mensual: reutiliza el permiso 'Reporte-Solvencia' del módulo
// 'Pago-Mensualidades' (mismo criterio que ya usa 'Reporte-Ingresos' en esta pantalla).
const MODULO_PAGO = 'Pago-Mensualidades';

const ciclos = ref<CicloOpcion[]>([]);
async function cargarCiclos() {
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data;
  } catch {
    ciclos.value = [];
  }
}
const cicloActivo = computed(() => ciclos.value.find((c) => c.estado === 'activo') ?? null);
const cicloActivoTexto = computed(() =>
  cicloActivo.value ? String(cicloActivo.value.anio) : 'No hay un ciclo activo',
);

const grados = ref<GradoCatalogo[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados');
    grados.value = response.data.filter((g: GradoCatalogo) => g.estado === 'activo');
  } catch {
    grados.value = [];
  }
}
// El select de Grado necesita el mismo orden (mayor a menor nivel académico) y la
// misma capitalización que ya usan los demás selectores de grado del proyecto
// (ver ordenGrados.ts); GradoCatalogo trae el nombre en `nombre`, no en `grado`,
// así que se remapea antes de ordenar (mismo criterio que GestionHorario.vue).
const gradosOrdenados = computed(() =>
  ordenarGrados(grados.value.map((g) => ({ id_grado: g.id_grado, grado: g.nombre, nivel: g.nivel }))),
);

// Este catálogo no es el listado plano de /secciones (el catálogo de nombres "A"/"B"/"C"):
// es la combinación grado+sección del ciclo activo (grado_seccion), la única forma de
// saber qué secciones ofrece CADA grado este ciclo. Por eso se pide a /asignacion-secciones
// y no a /secciones.
const secciones = ref<SeccionOpcion[]>([]);
async function cargarSecciones() {
  if (!cicloActivo.value) {
    secciones.value = [];
    return;
  }
  try {
    const response = await api.get('/asignacion-secciones', { params: { id_ciclo: cicloActivo.value.id_ciclo } });
    secciones.value = response.data
      .filter((gs: any) => gs.estado === 'activo')
      .map((gs: any) => ({ id_grado_seccion: gs.id_grado_seccion, id_grado: gs.id_grado, nombre: gs.seccion, estado: gs.estado }));
  } catch {
    secciones.value = [];
  }
}

// Catálogo para el buscador de alumno del modal de reporte de solvencia.
const alumnos = ref<AlumnoOpcion[]>([]);
async function cargarAlumnos() {
  try {
    const response = await api.get('/alumnos');
    alumnos.value = response.data.filter((a: AlumnoOpcion) => a.estado === 'activo');
  } catch {
    alumnos.value = [];
  }
}

const hoy = new Date();
// Si hoy es noviembre/diciembre (fuera del rango de mensualidad), cae en octubre
// en vez de un mes que no existe en el selector.
const mesElegido = ref<number>(Math.min(hoy.getMonth() + 1, MESES_MENSUALIDAD.length));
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
  if (!mesElegido.value || !cicloActivo.value) return;
  cargando.value = true;
  error.value = '';
  try {
    const response = await api.get('/pagos-mensualidades/control', {
      params: {
        mes: mesElegido.value,
        anio: cicloActivo.value.anio,
        id_grado: idGradoElegido.value ?? undefined,
        id_grado_seccion: idSeccionElegida.value ?? undefined,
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

watch([mesElegido, idGradoElegido, idSeccionElegida], cargarControl);

onMounted(async () => {
  if (!permisosService.puede(MODULO, 'ver')) return;
  // cargarSecciones depende de cicloActivo (ya resuelto), así que va después de cargarCiclos.
  await cargarCiclos();
  await Promise.all([cargarGrados(), cargarSecciones()]);
  await cargarControl();
  if (permisosService.puede(MODULO_PAGO, 'Reporte-Solvencia')) {
    cargarAlumnos();
  }
});

const refModalReporteSolvenciaMensualidad = ref<InstanceType<typeof ModalReporteSolvenciaMensualidad> | null>(null);
const generandoReporteSolvencia = ref(false);
const errorReporteSolvencia = ref<string | null>(null);

async function generarReporteSolvencia(filtros: FiltrosReporteSolvenciaMensualidad) {
  errorReporteSolvencia.value = null;
  generandoReporteSolvencia.value = true;

  try {
    // Se manda la fecha/hora del navegador del usuario (no la del servidor) para
    // que el PDF muestre "Generado el" con la hora local de quien lo pidió.
    const fechaGeneracion = new Date().toLocaleString();

    const response = await api.get('/pagos-mensualidades/reportes/solvencia', {
      params: { idAlumno: filtros.idAlumno, idCiclo: filtros.idCiclo, fechaGeneracion },
      responseType: 'blob',
    });

    const nombreArchivo =
      extraerNombreArchivo(response.headers['content-disposition']) ??
      `reporte-solvencia-mensualidad-${filtros.idAlumno}.pdf`;

    descargarBlob(new Blob([response.data], { type: 'application/pdf' }), nombreArchivo);
    refModalReporteSolvenciaMensualidad.value?.cerrar();
  } catch (err) {
    errorReporteSolvencia.value = await obtenerMensajeErrorDeBlob(err, 'No se pudo generar el reporte');
  } finally {
    generandoReporteSolvencia.value = false;
  }
}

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

</script>

<template>
  <div class="pagina-control-mensualidad min-vh-100 bg-light">
    <div class="container-fluid p-4">
      <div class="mb-4 d-flex flex-wrap justify-content-between align-items-end gap-2">
        <div>
          <h1 class="fuente-marca fs-4 text-dark mb-1">Control de Mensualidades</h1>
          <p class="text-secondary mb-0">
            Consultar qué alumnos ya pagaron la mensualidad de un mes y cuáles la tienen pendiente, por grado y sección.
          </p>
        </div>
        <button
          v-if="permisosService.puede(MODULO_PAGO, 'Reporte-Solvencia')"
          type="button"
          class="btn btn-outline-primary shrink-0"
          @click="abrirModal('modalReporteSolvenciaMensualidad')"
        >
          <i class="bi bi-file-earmark-pdf me-1"></i>Generar Reporte de Solvencia
        </button>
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
                <option v-for="(nombreMes, indice) in MESES_MENSUALIDAD" :key="indice" :value="indice + 1">
                  {{ nombreMes }}
                </option>
              </select>
            </div>
            <div>
              <label class="etiqueta-campo form-label">Grado</label>
              <select v-model.number="idGradoElegido" class="form-select">
                <option :value="null">Todos los grados</option>
                <option v-for="grado in gradosOrdenados" :key="grado.id_grado" :value="grado.id_grado">
                  {{ etiquetaGrado(grado) }}
                </option>
              </select>
            </div>
            <div>
              <label class="etiqueta-campo form-label">Sección</label>
              <select v-model.number="idSeccionElegida" class="form-select" :disabled="!idGradoElegido">
                <option :value="null">Todas las secciones</option>
                <option v-for="seccion in seccionesDelGrado" :key="seccion.id_grado_seccion" :value="seccion.id_grado_seccion">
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
              <td>{{ capitalizarTexto(fila.grado) }}</td>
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

    <ModalReporteSolvenciaMensualidad
      ref="refModalReporteSolvenciaMensualidad"
      :alumnos="alumnos"
      :ciclos="ciclos"
      :guardando="generandoReporteSolvencia"
      :error="errorReporteSolvencia"
      @generar="generarReporteSolvencia"
    />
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
