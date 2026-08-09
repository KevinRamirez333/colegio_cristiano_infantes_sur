<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoGrado, NivelDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    niveles?: NivelDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    niveles: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoGrado];
}>();

const form = reactive({
  nombre: '',
  idNivel: null as number | null,
});

function limpiarFormulario() {
  form.nombre = '';
  form.idNivel = null;
}

function guardar() {
  if (!form.idNivel) {
    return;
  }
  emit('guardar', {
    id_nivel: form.idNivel,
    nombre: form.nombre,
  });
}

function cerrar() {
  cerrarModal('modalCrearGrado');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del grado creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearGrado');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearGrado"
    icono="bi-diagram-3"
    titulo="Crear Nuevo Grado"
    texto-guardar="Guardar Grado"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.idNivel"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: Primero" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nivel Educativo <span class="text-danger">*</span></label>
      <select v-model="form.idNivel" class="form-select">
        <option :value="null" disabled>Selecciona un nivel educativo…</option>
        <option v-for="nivel in niveles" :key="nivel.id_nivel" :value="nivel.id_nivel">
          {{ nivel.nombre }}
        </option>
      </select>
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
