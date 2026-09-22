<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevaSeccion, GradoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    grados?: GradoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    grados: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaSeccion];
}>();

const form = reactive({
  nombre: '',
  idGrado: null as number | null,
  capacidad: 0,
});

function limpiarFormulario() {
  form.nombre = '';
  form.idGrado = null;
  form.capacidad = 0;
}

function guardar() {
  if (!form.idGrado || !form.capacidad) {
    return;
  }
  emit('guardar', {
    id_grado: form.idGrado,
    nombre: form.nombre,
    capacidad: form.capacidad,
  });
}

function cerrar() {
  cerrarModal('modalCrearSeccion');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la sección creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearSeccion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearSeccion"
    icono="bi-columns-gap"
    titulo="Crear Nueva Sección"
    texto-guardar="Guardar Sección"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.idGrado || !form.capacidad"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
      <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: A" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model="form.idGrado" class="form-select">
        <option :value="null" disabled>Selecciona un grado…</option>
        <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
          {{ grado.nombre }}
        </option>
      </select>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Capacidad <span class="text-danger">*</span></label>
      <input v-model.number="form.capacidad" type="number" min="1" class="form-control" placeholder="30" />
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
