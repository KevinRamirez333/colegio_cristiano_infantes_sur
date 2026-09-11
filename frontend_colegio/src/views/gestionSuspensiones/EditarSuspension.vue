<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionSuspension, Suspension } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    suspension: Suspension | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionSuspension];
}>();

const form = reactive({
  motivo: '',
  fecha_inicio: '',
  fecha_fin: '',
  observaciones: '',
});

// fecha_inicio/fecha_fin llegan como fecha/hora completa (el driver de MySQL serializa DATE como
// Date), por eso se recorta a los primeros 10 caracteres (yyyy-MM-dd) que espera <input type="date">.
function cargarFormulario(suspension: Suspension | null) {
  form.motivo = suspension?.motivo ?? '';
  form.fecha_inicio = suspension?.fecha_inicio ? String(suspension.fecha_inicio).slice(0, 10) : '';
  form.fecha_fin = suspension?.fecha_fin ? String(suspension.fecha_fin).slice(0, 10) : '';
  form.observaciones = suspension?.observaciones ?? '';
}

// Precarga el formulario cada vez que se selecciona una suspensión distinta para editar.
watch(() => props.suspension, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma suspensión (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.suspension para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.suspension);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarSuspension');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.suspension) {
    return;
  }
  emit('guardar', {
    id_suspension: props.suspension.id_suspension,
    motivo: form.motivo,
    fecha_inicio: form.fecha_inicio,
    fecha_fin: form.fecha_fin,
    observaciones: form.observaciones,
  });
}

function cerrar() {
  cerrarModal('modalEditarSuspension');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarSuspension"
    icono="bi-pencil-square"
    titulo="Editar Suspensión"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ suspension?.nombre }} {{ suspension?.apellido }}
      </p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo <span class="text-danger">*</span></label>
      <textarea v-model="form.motivo" class="form-control" rows="2" placeholder="Motivo de la suspensión"></textarea>
    </div>

    <div class="row g-2">
      <div class="col-6">
        <label class="etiqueta-campo form-label">Fecha Inicio <span class="text-danger">*</span></label>
        <input v-model="form.fecha_inicio" type="date" class="form-control" />
      </div>
      <div class="col-6">
        <label class="etiqueta-campo form-label">Fecha Fin <span class="text-danger">*</span></label>
        <input v-model="form.fecha_fin" type="date" class="form-control" />
      </div>
    </div>

    <div class="mb-3 mt-3">
      <label class="etiqueta-campo form-label">Observaciones</label>
      <textarea v-model="form.observaciones" class="form-control" rows="2" placeholder="Observaciones (opcional)"></textarea>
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
