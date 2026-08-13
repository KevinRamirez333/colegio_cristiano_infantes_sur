<script setup lang="ts">
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    // Id del elemento .modal, igual que en ModalBase.vue (ej. 'modalConfirmarBajaUsuario').
    id: string;
    icono?: string;
    titulo: string;
    mensaje: string;
    textoConfirmar?: string;
    textoConfirmando?: string;
    // 'peligro' (rojo) para acciones destructivas como dar de baja; 'primario' para el resto.
    variante?: 'peligro' | 'primario';
    confirmando?: boolean;
  }>(),
  {
    icono: 'bi-question-circle',
    textoConfirmar: 'Confirmar',
    textoConfirmando: 'Procesando…',
    variante: 'peligro',
    confirmando: false,
  },
);

const emit = defineEmits<{
  confirmar: [];
}>();

function cerrar() {
  cerrarModal(props.id);
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" :id="id" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi" :class="icono"></i> {{ titulo }}</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <slot>{{ mensaje }}</slot>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="confirmando">
            Cancelar
          </button>
          <button
            type="button"
            class="btn"
            :class="variante === 'peligro' ? 'btn-danger' : 'btn-primary'"
            :disabled="confirmando"
            @click="$emit('confirmar')"
          >
            {{ confirmando ? textoConfirmando : textoConfirmar }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Mismos tokens que ModalBase.vue (src/assets/tema.css), para que ambos modales
   se vean consistentes en todas las pantallas que usen confirmación. */
.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.encabezado-oscuro {
  background: var(--bs-dark);
  color: #fff;
  border-bottom: 3px solid var(--bs-warning);
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}
</style>
