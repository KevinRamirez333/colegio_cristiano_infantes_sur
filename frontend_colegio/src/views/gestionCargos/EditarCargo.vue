<script setup lang="ts">
import { reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Cargo, DatosEdicionCargo } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    cargo: Cargo | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionCargo];
}>();

const form = reactive({
  nombre: '',
});

// Precarga el formulario cada vez que se selecciona un cargo distinto para editar.
watch(
  () => props.cargo,
  (cargo) => {
    form.nombre = cargo?.nombre ?? '';
  },
  { immediate: true },
);

function guardar() {
  if (!props.cargo) {
    return;
  }
  emit('guardar', {
    id_cargo: props.cargo.id_cargo,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarCargo');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarCargo"
    icono="bi-pencil-square"
    titulo="Editar Cargo"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Director" />
    </div>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. Aquí solo queda
   lo específico del contenido de este formulario. */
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
