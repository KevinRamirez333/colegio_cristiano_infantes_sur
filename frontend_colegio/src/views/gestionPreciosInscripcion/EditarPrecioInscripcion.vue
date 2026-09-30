<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import { cerrarModal } from '@/utils/modal';
import { etiquetaGrado } from '@/utils/ordenGrados';
import type { DatosEdicionPrecioInscripcion, GradoConNivel, PrecioInscripcionPorGrado } from './tipos';

const props = withDefaults(
  defineProps<{
    precio: PrecioInscripcionPorGrado | null;
    grados: GradoConNivel[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

// PrecioInscripcionPorGrado no trae el nivel (ver tipos.ts): se busca en el catálogo
// de grados, igual que nivelDeGrado() en GestionPrecioInscripcion.vue, para mostrar
// "Tercero - Primaria" en vez de solo el nombre del grado.
const etiquetaGradoPrecio = computed(() => {
  if (!props.precio) return '';
  const grado = props.grados.find((g) => g.id_grado === props.precio!.id_grado);
  return grado ? etiquetaGrado({ ...grado, grado: grado.nombre }) : props.precio.grado;
});

const emit = defineEmits<{
  guardar: [datos: DatosEdicionPrecioInscripcion];
}>();

const form = reactive({
  monto: null as number | null,
  motivo: '',
});

// A diferencia de Crear (que abre siempre limpio), Editar recibe el precio ya elegido
// como prop, así que el formulario se rellena cuando cambia esa prop (mismo patrón
// que EditarGrado.vue/EditarCicloEscolar.vue). El motivo siempre inicia vacío.
watch(
  () => props.precio,
  (precio) => {
    form.monto = precio?.monto ?? null;
    form.motivo = '';
  },
  { immediate: true },
);

// El motivo solo es obligatorio cuando el monto realmente cambia respecto al precio
// original: guardar el mismo monto que ya tenía (por ejemplo, solo para confirmarlo)
// no es una modificación real, así que no hay nada que justificar (mismo criterio que
// EditarActividad.vue -> cambioMonto, y que guardarPrecios() en el backend).
const cambioMonto = computed(
  () => props.precio !== null && Number(form.monto ?? 0) !== Number(props.precio.monto ?? 0),
);

function puedeGuardar(): boolean {
  if (!props.precio || form.monto === null || Number(form.monto) < 0) return false;
  return !cambioMonto.value || form.motivo.trim().length > 0;
}

function guardar() {
  if (!props.precio || form.monto === null) return;
  emit('guardar', {
    id_grado: props.precio.id_grado,
    monto: Number(form.monto),
    motivo: cambioMonto.value ? form.motivo.trim() : undefined,
  });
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
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Grado</label>
      <input type="text" class="form-control" :value="etiquetaGradoPrecio" disabled />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto (Q) <span class="text-danger">*</span></label>
      <input v-model.number="form.monto" type="number" min="0" step="0.01" class="form-control" />
    </div>

    <div v-if="cambioMonto" class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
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
