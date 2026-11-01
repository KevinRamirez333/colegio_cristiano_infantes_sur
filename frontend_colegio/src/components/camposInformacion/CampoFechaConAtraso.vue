<script setup lang="ts">
import { computed } from 'vue';
import { fechaLocalHaceDias, fechaLocalHoy } from '@/utils/fechaLocal';

// Fecha de un registro que es hoy por defecto, pero admite hasta 3 días de atraso (ej. cobrar
// el viernes y registrar el lunes). Nunca se admite una fecha futura. Si la fecha no es hoy
// se pide el motivo, que el padre manda al backend como motivo_bitacora y queda en la bitácora.
// El backend valida el mismo rango (common/utils/validarFechaConAtraso.ts).
const DIAS_HACIA_ATRAS = 3;

const fecha = defineModel<string>('fecha', { required: true });
const motivo = defineModel<string>('motivo', { required: true });

withDefaults(defineProps<{ etiqueta?: string }>(), { etiqueta: 'Fecha' });

const fechaMinima = computed(() => fechaLocalHaceDias(DIAS_HACIA_ATRAS));
const fechaMaxima = computed(() => fechaLocalHoy());
const fechaNoEsHoy = computed(() => !!fecha.value && fecha.value !== fechaLocalHoy());
</script>

<template>
  <div class="mb-3">
    <label class="etiqueta-campo form-label">{{ etiqueta }} <span class="text-danger">*</span></label>
    <input v-model="fecha" type="date" class="form-control" :min="fechaMinima" :max="fechaMaxima" />
    <div class="form-text">Por defecto es hoy. Solo se admiten hasta {{ DIAS_HACIA_ATRAS }} días de atraso.</div>
  </div>

  <div v-if="fechaNoEsHoy" class="mb-3">
    <label class="etiqueta-campo form-label">Motivo de la fecha <span class="text-danger">*</span></label>
    <input
      v-model="motivo"
      type="text"
      class="form-control"
      maxlength="500"
      placeholder="ej: se cobró el viernes y se registró hasta hoy"
      autocomplete="off"
    />
    <div class="form-text">
      Obligatorio porque la fecha no es la de hoy. Queda registro de este motivo y de quién lo registró.
    </div>
  </div>
</template>
