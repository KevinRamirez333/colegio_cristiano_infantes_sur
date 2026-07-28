<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Adelanto } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    adelanto: Adelanto | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  confirmar: [];
}>();

function cerrar() {
  cerrarModal('modalAnularAdelanto');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalAnularAdelanto"
    icono="bi-exclamation-triangle"
    titulo="Anular Adelanto"
    texto-guardar="Anular Adelanto"
    texto-guardando="Anulando…"
    :error="error"
    :guardando="guardando"
    @guardar="emit('confirmar')"
  >
    <p v-if="adelanto" class="mb-0">
      ¿Confirmas anular el adelanto de
      <strong>Q{{ Number(adelanto.monto_total).toFixed(2) }}</strong>
      de <strong>{{ adelanto.nombre }} {{ adelanto.apellido }}</strong>? Esta acción no se puede
      deshacer. Si todavía tiene saldo pendiente
      (Q{{ Number(adelanto.saldo_pendiente).toFixed(2) }}), dejará de descontarse en las próximas
      planillas.
    </p>
  </ModalBase>
</template>
