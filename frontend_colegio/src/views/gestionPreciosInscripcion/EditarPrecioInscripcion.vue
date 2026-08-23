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
  motivo: '',
});

// A diferencia de Crear (que abre siempre limpio), Editar recibe el precio ya elegido
// como prop, así que el formulario se rellena cuando cambia esa prop (mismo patrón
// que EditarGrado.vue/EditarCicloEscolar.vue). El motivo siempre inicia vacío: es
// obligatorio dejar constancia de por qué se modificó este precio ya existente.
watch(
  () => props.precio,
  (precio) => {
    form.monto = precio?.monto ?? null;
    form.motivo = '';
  },
  { immediate: true },
);

function puedeGuardar(): boolean {
  return !!props.precio && form.monto !== null && Number(form.monto) >= 0 && form.motivo.trim().length > 0;
}

function guardar() {
  if (!props.precio || form.monto === null) return;
  emit('guardar', { id_grado: props.precio.id_grado, monto: Number(form.monto), motivo: form.motivo.trim() });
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
    :deshabilitar-guardar="!puedeGuardar()"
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

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
      <!-- Campos señuelo para engañar al autocompletado del navegador -->
      <input
        type="text"
        name="falsausernameremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <input
        type="password"
        name="falsapasswordremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. ajuste anual de precios"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        data-form-type="other"
        data-lpignore="true"
        data-1p-ignore
      ></textarea>
      <div class="form-text">
        Este precio ya estaba configurado; queda registro de este cambio en el historial.
      </div>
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
