<script setup lang="ts">
import { reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { DatosEdicionPrecioInscripcion, PrecioInscripcionPorGrado } from './tipos';

const props = withDefaults(
  defineProps<{
    precio: PrecioInscripcionPorGrado | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionPrecioInscripcion];
}>();

const form = reactive({
  monto: null as number | null,
});

// A diferencia de Crear (que abre siempre limpio), Editar recibe el precio ya elegido
// como prop, así que el formulario se rellena cuando cambia esa prop (mismo patrón
// que EditarGrado.vue/EditarCicloEscolar.vue).
watch(
  () => props.precio,
  (precio) => {
    form.monto = precio?.monto ?? null;
  },
  { immediate: true },
);

function guardar() {
  if (!props.precio || form.monto === null || Number(form.monto) < 0) return;
  emit('guardar', { id_grado: props.precio.id_grado, monto: Number(form.monto) });
}

function cerrar() {
  cerrarModal('modalEditarPrecioInscripcion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarPrecioInscripcion"
    icono="bi-pencil-square"
    titulo="Editar Precio de Inscripción"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="form.monto === null || Number(form.monto) < 0"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado</label>
      <input type="text" class="form-control" :value="precio?.grado ?? ''" disabled />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto (Q) <span class="text-danger">*</span></label>
      <input v-model.number="form.monto" type="number" min="0" step="0.01" class="form-control" />
    </div>
  </ModalBase>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
