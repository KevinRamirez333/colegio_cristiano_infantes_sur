<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Seccion, DatosEdicionSeccion, GradoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    seccion: Seccion | null;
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
  guardar: [datos: DatosEdicionSeccion];
}>();

const form = reactive({
  nombre: '',
  idGrado: null as number | null,
  capacidad: 0,
});

function cargarFormulario(seccion: Seccion | null) {
  form.nombre = seccion?.nombre ?? '';
  form.idGrado = seccion?.id_grado ?? null;
  form.capacidad = seccion?.capacidad ?? 0;
}

// Precarga el formulario cada vez que se selecciona una sección distinta para editar.
watch(() => props.seccion, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma sección (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.seccion para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.seccion);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarSeccion');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.seccion || !form.idGrado || !form.capacidad) {
    return;
  }
  emit('guardar', {
    id_seccion: props.seccion.id_seccion,
    id_grado: form.idGrado,
    nombre: form.nombre,
    capacidad: form.capacidad,
  });
}

function cerrar() {
  cerrarModal('modalEditarSeccion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarSeccion"
    icono="bi-pencil-square"
    titulo="Editar Sección"
    texto-guardar="Guardar Cambios"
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
