<script setup lang="ts">
export interface TarjetaEstadistica {
  etiqueta: string;
  // string para valores ya formateados (ej. "Q2,400.00"); las tarjetas de conteo simple
  // siguen pasando number.
  valor: number | string;
  icono: string;
  clase: string;
}

withDefaults(
  defineProps<{
    tarjetas: TarjetaEstadistica[];
    // Cantidad de columnas en pantallas medianas (md) hacia arriba. En móvil
    // siempre son 2 columnas (row-cols-2). Por defecto 3 (la mayoría de las
    // pantallas tienen 3 tarjetas); gestionUsuarios.vue pasa 4.
    columnasMd?: number;
  }>(),
  {
    columnasMd: 3,
  },
);
</script>

<template>
  <div class="row row-cols-2 g-3 mb-4" :class="`row-cols-md-${columnasMd}`">
    <div class="col" v-for="tarjeta in tarjetas" :key="tarjeta.etiqueta">
      <div class="card shadow-sm h-100">
        <div class="card-body d-flex align-items-center gap-3">
          <div
            class="icono-estadistica d-flex align-items-center justify-content-center flex-shrink-0 rounded-3"
            :class="tarjeta.clase"
          >
            <i class="bi" :class="tarjeta.icono"></i>
          </div>
          <div>
            <div class="numero-estadistica">{{ tarjeta.valor }}</div>
            <div class="small text-secondary">{{ tarjeta.etiqueta }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.icono-estadistica {
  width: 40px;
  height: 40px;
  font-size: 1.05rem;
}

.numero-estadistica {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--bs-dark);
  line-height: 1;
}
</style>
