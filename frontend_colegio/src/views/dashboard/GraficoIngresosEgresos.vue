<script setup lang="ts">
import { computed } from 'vue';
import { Bar as GraficaDeBarras } from 'vue-chartjs';
import {
  Chart as RegistroDeGraficas,
  Title as TituloDeGrafica,
  Tooltip as EtiquetaFlotante,
  Legend as LeyendaDeGrafica,
  BarElement as FormaDeBarra,
  CategoryScale as EjeHorizontalMeses,
  LinearScale as EjeVerticalMontos,
} from 'chart.js';
import { NOMBRES_MESES } from '@/utils/meses';
import type { IngresoEgresoPorMes } from './tipos';

// La librería de gráficas no dibuja nada hasta que se le avisa, una por una, qué
// piezas va a necesitar este gráfico: la forma de barra, el eje horizontal (los
// meses, abajo), el eje vertical (los montos en quetzales, al lado), la leyenda y
// la etiqueta que aparece al pasar el mouse sobre una barra. Así no se cargan de
// más las piezas de otro tipo de gráfica (por ejemplo un circular) que este
// componente no usa.
RegistroDeGraficas.register(
  TituloDeGrafica,
  EtiquetaFlotante,
  LeyendaDeGrafica,
  FormaDeBarra,
  EjeHorizontalMeses,
  EjeVerticalMontos,
);

const props = defineProps<{
  serie: IngresoEgresoPorMes[];
}>();

// Colores institucionales (ver src/assets/tema.css): se leen del DOM en vez de
// escribirlos aparte aquí, para que si la paleta cambia algún día, esta gráfica
// la siga automáticamente sin tocar este archivo.
function colorInstitucional(variable: string, respaldo: string): string {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return valor || respaldo;
}

// Si la serie abarca más de un año (cobros de diciembre del año anterior para este ciclo),
// cada mes lleva su año abreviado ("Dic 26") para no confundir los dos diciembres.
const abarcaVariosAnios = computed(() => new Set(props.serie.map((fila) => fila.anio)).size > 1);

const datosGrafica = computed(() => ({
  labels: props.serie.map((fila) => {
    const nombre = NOMBRES_MESES[fila.mes - 1]?.slice(0, 3) ?? '';
    return abarcaVariosAnios.value ? `${nombre} ${String(fila.anio).slice(2)}` : nombre;
  }),
  datasets: [
    {
      label: 'Ingresos',
      data: props.serie.map((fila) => fila.ingresos),
      backgroundColor: colorInstitucional('--bs-primary', '#254e94'),
      borderRadius: 4,
    },
    {
      label: 'Egresos',
      data: props.serie.map((fila) => fila.egresos),
      backgroundColor: colorInstitucional('--bs-danger', '#dc2626'),
      borderRadius: 4,
    },
  ],
}));

const opcionesGrafica = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' as const },
  },
  scales: {
    y: { beginAtZero: true },
  },
};
</script>

<template>
  <div class="card shadow-sm h-100">
    <div class="card-body">
      <div class="fw-semibold text-dark mb-2">Ingresos vs Egresos</div>
      <div v-if="serie.length === 0" class="text-center text-secondary py-4">Sin datos para mostrar.</div>
      <div v-else class="contenedor-grafica">
        <GraficaDeBarras :data="datosGrafica" :options="opcionesGrafica" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.contenedor-grafica {
  height: 280px;
}
</style>
