<script setup lang="ts">
import { onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CicloEscolar, DatosEdicionCicloEscolar } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    ciclo: CicloEscolar | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionCicloEscolar];
}>();

const form = reactive({
  anio: null as number | null,
  descripcion: '',
  fechaInicio: '',
  fechaFin: '',
});

// fecha_inicio/fecha_fin llegan como fecha/hora completa (el driver de MySQL serializa
// DATE como Date), por eso se recortan a los primeros 10 caracteres (yyyy-MM-dd) que
// espera <input type="date">.
function cargarFormulario(ciclo: CicloEscolar | null) {
  form.anio = ciclo?.anio ?? null;
  form.descripcion = ciclo?.descripcion ?? '';
  form.fechaInicio = ciclo?.fecha_inicio ? String(ciclo.fecha_inicio).slice(0, 10) : '';
  form.fechaFin = ciclo?.fecha_fin ? String(ciclo.fecha_fin).slice(0, 10) : '';
}

// Precarga el formulario cada vez que se selecciona un ciclo distinto para editar.
watch(() => props.ciclo, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo ciclo (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.ciclo para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.ciclo);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarCicloEscolar');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.ciclo) {
    return;
  }
  emit('guardar', {
    id_ciclo: props.ciclo.id_ciclo,
    anio: form.anio,
    descripcion: form.descripcion,
    fecha_inicio: form.fechaInicio,
    fecha_fin: form.fechaFin,
  });
}

function cerrar() {
  cerrarModal('modalEditarCicloEscolar');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarCicloEscolar"
    icono="bi-pencil-square"
    titulo="Editar Ciclo Escolar"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-4">
        <label class="etiqueta-campo form-label">Año <span class="text-danger">*</span></label>
        <input v-model.number="form.anio" type="number" class="form-control" placeholder="ej: 2026" />
      </div>
      <div class="col-md-8">
        <label class="etiqueta-campo form-label">Descripción</label>
        <input v-model="form.descripcion" type="text" class="form-control" placeholder="ej: Ciclo lectivo 2026" />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Inicio <span class="text-danger">*</span></label>
        <input v-model="form.fechaInicio" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Fin <span class="text-danger">*</span></label>
        <input v-model="form.fechaFin" type="date" class="form-control" />
      </div>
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
