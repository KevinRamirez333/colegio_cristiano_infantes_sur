<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevoEgreso, TipoEgresoOpcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

withDefaults(
  defineProps<{
    tiposEgreso: TipoEgresoOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoEgreso];
}>();

const form = reactive({
  idTipoEgreso: null as number | null,
  fecha: '',
  descripcion: '',
  monto: null as number | null,
});

function limpiarFormulario() {
  form.idTipoEgreso = null;
  form.fecha = '';
  form.descripcion = '';
  form.monto = null;
}

function guardar() {
  emit('guardar', {
    id_tipo_egreso: form.idTipoEgreso as number,
    fecha: form.fecha,
    descripcion: form.descripcion || null,
    monto: form.monto as number,
  });
}

function cerrar() {
  cerrarModal('modalCrearEgreso');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del egreso registrado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearEgreso');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearEgreso"
    icono="bi-cash-stack"
    titulo="Registrar Nuevo Egreso"
    texto-guardar="Guardar Egreso"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Tipo de Egreso <span class="text-danger">*</span></label>
        <select v-model="form.idTipoEgreso" class="form-select">
          <option :value="null" disabled>Selecciona un tipo…</option>
          <option v-for="tipo in tiposEgreso" :key="tipo.id_tipo_egreso" :value="tipo.id_tipo_egreso">
            {{ capitalizarTexto(tipo.nombre) }}
          </option>
        </select>
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha <span class="text-danger">*</span></label>
        <input v-model="form.fecha" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Monto <span class="text-danger">*</span></label>
        <input v-model.number="form.monto" type="number" min="0" step="0.01" class="form-control" placeholder="ej: 250.00" />
      </div>
      <div class="col-12">
        <label class="etiqueta-campo form-label">Descripción</label>
        <input v-model="form.descripcion" type="text" class="form-control" placeholder="ej: Pago de energía eléctrica" maxlength="200" />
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
