<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas, { type TarjetaEstadistica } from '@/components/tarjetas/TarjetasEstadisticas.vue';
import GraficoIngresosEgresos from './GraficoIngresosEgresos.vue';
import GraficoAlumnosPorNivel from './GraficoAlumnosPorNivel.vue';
import AlertasMorosidad from './AlertasMorosidad.vue';
import PagosDelDia from './PagosDelDia.vue';
import ActividadesProximas from './ActividadesProximas.vue';
import { NOMBRES_MESES } from '@/utils/meses';
import type { DatosDashboard, ResumenMensual } from './tipos';

const MODULO = 'Dashboard';

const datos = ref<DatosDashboard | null>(null);
const cargando = ref(false);
const error = ref('');

// Selector de mes de las tarjetas financieras. Por defecto es el mes actual, cuyos
// totales ya vienen en GET /dashboard; solo al elegir otro mes se piden aparte.
const mesElegido = ref<number | null>(null);
const resumenOtroMes = ref<ResumenMensual | null>(null);
const cargandoResumen = ref(false);

// Meses que cubre el ciclo activo (los mismos de la gráfica), en orden.
const opcionesMes = computed(() =>
  (datos.value?.ingresosEgresosPorMes ?? []).map((fila) => ({
    mes: fila.mes,
    nombre: NOMBRES_MESES[fila.mes - 1],
  })),
);

const ingresosElegido = computed(() => {
  if (!datos.value) return 0;
  if (mesElegido.value === datos.value.mesActual) return datos.value.ingresosMes;
  return resumenOtroMes.value?.ingresos ?? 0;
});

const egresosElegido = computed(() => {
  if (!datos.value) return 0;
  if (mesElegido.value === datos.value.mesActual) return datos.value.egresosMes;
  return resumenOtroMes.value?.egresos ?? 0;
});

async function cambiarMes() {
  const mes = mesElegido.value;
  resumenOtroMes.value = null;
  if (!mes || !datos.value || mes === datos.value.mesActual) return;

  cargandoResumen.value = true;
  error.value = '';
  try {
    const response = await api.get('/dashboard/resumen-mensual', { params: { mes } });
    // Si mientras tanto se eligió otro mes, esta respuesta ya no corresponde.
    if (mesElegido.value === mes) {
      resumenOtroMes.value = response.data;
    }
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cargar el resumen del mes';
  } finally {
    cargandoResumen.value = false;
  }
}

async function cargarDatos() {
  cargando.value = true;
  error.value = '';
  try {
    const response = await api.get('/dashboard');
    datos.value = response.data;
    // Mes de hoy si el ciclo lo cubre; si no (ciclo terminado o por empezar), el último del ciclo.
    const meses = (datos.value?.ingresosEgresosPorMes ?? []).map((fila) => fila.mes);
    mesElegido.value = meses.includes(datos.value!.mesActual) ? datos.value!.mesActual : (meses.at(-1) ?? null);
    await cambiarMes();
  } catch (err: any) {
    error.value = err.response?.data?.message ?? 'No se pudo cargar la información del dashboard';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede(MODULO, 'Ver')) {
    cargarDatos();
  }
});

// Q con separador de miles (ej. "Q85,400.00"); a diferencia del resto del sistema
// (que solo usa Number(x).toFixed(2)), aquí sí hace falta porque estos montos son
// totales acumulados de todo el mes, no un pago puntual.
function formatearQuetzales(monto: number): string {
  return `Q${monto.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const tarjetas = computed<TarjetaEstadistica[]>(() => {
  if (!datos.value) return [];
  return [
    {
      etiqueta: 'Estudiantes Activos',
      valor: datos.value.estudiantesActivos,
      icono: 'bi-mortarboard',
      clase: 'bg-primary-subtle text-primary',
    },
    {
      etiqueta: 'Docentes Activos',
      valor: datos.value.docentesActivos,
      icono: 'bi-person-badge',
      clase: 'bg-warning-subtle text-warning-emphasis',
    },
    {
      etiqueta: 'Ingresos del Mes',
      valor: formatearQuetzales(ingresosElegido.value),
      icono: 'bi-graph-up-arrow',
      clase: 'bg-success-subtle text-success',
    },
    {
      etiqueta: 'Egresos del Mes',
      valor: formatearQuetzales(egresosElegido.value),
      icono: 'bi-graph-down-arrow',
      clase: 'bg-danger-subtle text-danger',
    },
    {
      etiqueta: 'Balance del Mes',
      valor: formatearQuetzales(ingresosElegido.value - egresosElegido.value),
      icono: 'bi-calculator',
      clase: 'bg-secondary-subtle text-dark',
    },
  ];
});
</script>

<template>
  <div class="pagina-dashboard min-vh-100 bg-light">
    <div class="container-fluid p-4">
      <div v-if="!permisosService.puede(MODULO, 'Ver')" class="alert alert-secondary">
        No tienes permiso para ver el dashboard.
      </div>

      <template v-else>
        <AvisoError :mensaje="error" variante="pagina" />

        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <h1 class="fuente-marca fs-4 text-dark mb-0">
            Ciclo Escolar {{ datos?.ciclo.anio ?? '' }}
          </h1>
          <div v-if="datos" class="d-flex align-items-center gap-2">
            <label for="selectorMesDashboard" class="etiqueta-campo form-label mb-0">Mes</label>
            <select
              id="selectorMesDashboard"
              v-model.number="mesElegido"
              class="form-select form-select-sm w-auto"
              :disabled="cargandoResumen"
              @change="cambiarMes"
            >
              <option v-for="opcion in opcionesMes" :key="opcion.mes" :value="opcion.mes">
                {{ opcion.nombre }}
              </option>
            </select>
          </div>
        </div>

        <div v-if="cargando" class="text-center text-secondary py-5">Cargando información…</div>

        <template v-else-if="datos">
          <TarjetasEstadisticas :tarjetas="tarjetas" :columnas-md="5" />

          <div class="row g-3 mb-3">
            <div class="col-lg-7">
              <GraficoIngresosEgresos :serie="datos.ingresosEgresosPorMes" />
            </div>
            <div class="col-lg-5">
              <GraficoAlumnosPorNivel :alumnos-por-nivel="datos.alumnosPorNivel" />
            </div>
          </div>

          <div class="row g-3">
            <div class="col-lg-7">
              <div class="card shadow-sm h-100">
                <div class="card-body">
                  <AlertasMorosidad
                    :mes="datos.morosidad.mes"
                    :anio="datos.morosidad.anio"
                    :alumnos="datos.morosidad.alumnos"
                  />
                  <hr />
                  <PagosDelDia :pagos="datos.pagosDelDia" />
                </div>
              </div>
            </div>
            <div class="col-lg-5">
              <ActividadesProximas :actividades="datos.actividadesProximas" />
            </div>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pagina-dashboard {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}
</style>
