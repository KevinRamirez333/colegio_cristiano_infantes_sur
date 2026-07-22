<script setup lang="ts">
import { reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionTipoEmpleado, TipoEmpleado } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    tipoEmpleado: TipoEmpleado | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionTipoEmpleado];
}>();

const form = reactive({
  nombre: '',
});

// Precarga el formulario cada vez que se selecciona un tipo de empleado distinto para editar.
watch(
  () => props.tipoEmpleado,
  (tipoEmpleado) => {
    form.nombre = tipoEmpleado?.nombre ?? '';
  },
  { immediate: true },
);

function guardar() {
  if (!props.tipoEmpleado) {
    return;
  }
  emit('guardar', {
    id_tipo: props.tipoEmpleado.id_tipo,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalEditarTipoEmpleado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarTipoEmpleado"
    icono="bi-pencil-square"
    titulo="Editar Tipo de Empleado"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Administrativo" />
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
