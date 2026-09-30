<script setup lang="ts">
import { computed } from 'vue';
import { Doughnut as GraficaCircular } from 'vue-chartjs';
import {
  Chart as RegistroDeGraficas,
  Tooltip as EtiquetaFlotante,
  Legend as LeyendaDeGrafica,
  ArcElement as FormaDeSector,
} from 'chart.js';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import type { AlumnosPorNivel } from './tipos';

// Mismo motivo que en GraficoIngresosEgresos.vue: hay que avisarle a la librería de
// gráficas qué piezas usa esta en particular. Un circular no tiene ejes (no compara
// barras contra una escala), así que solo necesita la forma de cada sector, la
// leyenda y la etiqueta al pasar el mouse.
RegistroDeGraficas.register(EtiquetaFlotante, LeyendaDeGrafica, FormaDeSector);

const props = defineProps<{
  alumnosPorNivel: AlumnosPorNivel[];
}>();

// Mismos colores institucionales que el resto del sistema (ver src/assets/tema.css),
// más un par de respaldo por si algún día hay más de 4 niveles educativos.
const COLORES_POR_SECTOR = ['#254e94', '#c8991a', '#16a34a', '#dc2626', '#7c3aed', '#0891b2'];

const datosGrafica = computed(() => ({
  labels: props.alumnosPorNivel.map((fila) => capitalizarTexto(fila.nivel)),
  datasets: [
    {
      data: props.alumnosPorNivel.map((fila) => fila.cantidad),
      backgroundColor: props.alumnosPorNivel.map((_, indice) => COLORES_POR_SECTOR[indice % COLORES_POR_SECTOR.length]),
      borderWidth: 0,
    },
  ],
}));

const opcionesGrafica = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom' as const },
  },
};
</script>

<template>
  <div class="card shadow-sm h-100">
    <div class="card-body">
      <div class="fw-semibold text-dark mb-2">Alumnos por Nivel</div>
      <div v-if="alumnosPorNivel.length === 0" class="text-center text-secondary py-4">Sin datos para mostrar.</div>
      <div v-else class="contenedor-grafica">
        <GraficaCircular :data="datosGrafica" :options="opcionesGrafica" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.contenedor-grafica {
  height: 280px;
}
</style>
