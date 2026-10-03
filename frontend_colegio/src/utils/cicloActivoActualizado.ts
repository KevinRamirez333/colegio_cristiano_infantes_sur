import { ref } from 'vue';

// Señal mínima para que menu.vue sepa que debe volver a consultar el ciclo activo que
// muestra en la barra superior, justo después de que Gestión de Ciclo Escolar reabra o
// cierre un ciclo. A propósito NO guarda ningún dato (no es una caché del ciclo activo
// que otros módulos puedan leer): solo avisa que algo cambió para que se vuelva a
// consultar fresco, igual que ya hace menu.vue al montarse.
export const cicloActivoCambio = ref(0);

export function notificarCambioCicloActivo() {
  cicloActivoCambio.value++;
}
