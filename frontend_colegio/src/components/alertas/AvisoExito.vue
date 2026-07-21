<script setup lang="ts">
import { onUnmounted, ref } from 'vue';

const mensaje = ref('');
let temporizador: ReturnType<typeof setTimeout> | null = null;

function mostrar(texto: string, duracionMs = 3000) {
  mensaje.value = texto;
  if (temporizador) clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    mensaje.value = '';
  }, duracionMs);
}

onUnmounted(() => {
  if (temporizador) clearTimeout(temporizador);
});

defineExpose({ mostrar });
</script>

<template>
  <transition name="aviso-exito">
    <div
      v-if="mensaje"
      class="aviso-exito position-fixed top-0 end-0 m-3 bg-success text-white shadow rounded-3 d-flex align-items-center gap-2 py-2 px-3 fw-semibold small"
      role="status"
      aria-live="polite"
    >
      <i class="bi bi-check-circle-fill"></i>{{ mensaje }}
    </div>
  </transition>
</template>

<style scoped>
.aviso-exito {
  z-index: 1090;
}

.aviso-exito-enter-active,
.aviso-exito-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.aviso-exito-enter-from,
.aviso-exito-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
