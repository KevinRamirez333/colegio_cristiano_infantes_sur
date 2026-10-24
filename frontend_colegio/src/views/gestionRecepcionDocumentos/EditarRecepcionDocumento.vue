<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionRecepcion, RecepcionDocumento } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';

const props = withDefaults(
  defineProps<{
    recepcion: RecepcionDocumento | null;
    nombreTipoDocumento: string;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionRecepcion];
}>();

const form = reactive({
  estado: 'pendiente' as RecepcionDocumento['estado'],
  fecha_recepcion: '',
});

function cargarFormulario(recepcion: RecepcionDocumento | null) {
  form.estado = recepcion?.estado ?? 'pendiente';
  form.fecha_recepcion = recepcion?.fecha_recepcion?.slice(0, 10) ?? '';
}

// La fecha acompaña al estado:
// - Pendiente: el documento no está en la escuela, no hay fecha de recepción.
// - Si el estado vuelve al que tenía el registro, se restaura su fecha original.
// - Si el documento estaba pendiente, o pasa a recibido (p. ej. incompleto -> recibido), se
//   propone la fecha de hoy, que quien edita puede cambiar.
// - Recibido -> incompleto conserva la fecha en que llegó el documento.
function alCambiarEstado() {
  if (form.estado === 'pendiente') {
    form.fecha_recepcion = '';
    return;
  }
  const original = props.recepcion;
  const fechaOriginal = original?.fecha_recepcion?.slice(0, 10) ?? '';
  if (original && form.estado === original.estado) {
    form.fecha_recepcion = fechaOriginal;
  } else if (original?.estado === 'pendiente' || form.estado === 'recibido') {
    form.fecha_recepcion = fechaLocalHoy();
  } else {
    form.fecha_recepcion = fechaOriginal || fechaLocalHoy();
  }
}

// Precarga el formulario cada vez que se selecciona una recepción distinta para editar.
watch(() => props.recepcion, cargarFormulario, { immediate: true });

// Si se reabre el modal para la misma recepción (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.recepcion para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.recepcion);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarRecepcionDocumento');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.recepcion) {
    return;
  }
  emit('guardar', {
    id_recepcion: props.recepcion.id_recepcion,
    estado: form.estado,
    fecha_recepcion: form.fecha_recepcion,
  });
}

function cerrar() {
  cerrarModal('modalEditarRecepcionDocumento');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarRecepcionDocumento"
    icono="bi-pencil-square"
    titulo="Editar Recepción de Documento"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="form.estado !== 'pendiente' && !form.fecha_recepcion"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ recepcion?.nombre }} {{ recepcion?.apellido }}
      </p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Encargado (entregó)</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ recepcion?.encargado_nombre }} {{ recepcion?.encargado_apellido }}
      </p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Documento</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreTipoDocumento }}</p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Estado <span class="text-danger">*</span></label>
      <select v-model="form.estado" class="form-select" @change="alCambiarEstado">
        <option value="pendiente">Pendiente</option>
        <option value="recibido">Recibido</option>
        <option value="incompleto">Incompleto</option>
      </select>
    </div>

    <div v-if="form.estado !== 'pendiente'" class="mb-3">
      <label class="etiqueta-campo form-label">Fecha de Recepción <span class="text-danger">*</span></label>
      <input v-model="form.fecha_recepcion" type="date" class="form-control" :max="fechaLocalHoy()" />
    </div>
    <div v-else class="form-text mb-3">Un documento pendiente no tiene fecha de recepción.</div>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
