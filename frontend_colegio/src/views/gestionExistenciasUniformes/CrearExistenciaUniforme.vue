<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosNuevaExistencia, ExistenciaUniforme, TallaOpcion, UniformeOpcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';

const props = withDefaults(
  defineProps<{
    uniformes: UniformeOpcion[];
    tallas: TallaOpcion[];
    existenciasRegistradas: ExistenciaUniforme[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaExistencia];
}>();

const form = reactive({
  id_uniforme: null as number | null,
  id_talla: null as number | null,
  existencias: null as number | null,
});

// Solo se pueden registrar existencias de uniformes y tallas activos.
const uniformesActivos = computed(() => props.uniformes.filter((u) => u.estado === 'activo'));
const tallasActivas = computed(() => props.tallas.filter((t) => t.estado === 'activo'));

// Solo se ofrecen las tallas que el uniforme elegido aún no tiene registradas: las demás
// ya existen y sus unidades se modifican con entradas y salidas, no desde aquí.
const tallasDisponibles = computed(() => {
  const ocupadas = new Set(
    props.existenciasRegistradas.filter((e) => e.id_uniforme === form.id_uniforme).map((e) => e.id_talla),
  );
  return tallasActivas.value.filter((t) => !ocupadas.has(t.id_talla));
});

const sinTallasDisponibles = computed(() => form.id_uniforme !== null && tallasDisponibles.value.length === 0);

function limpiarFormulario() {
  form.id_uniforme = null;
  form.id_talla = null;
  form.existencias = null;
}

function guardar() {
  emit('guardar', {
    id_uniforme: form.id_uniforme ?? 0,
    id_talla: form.id_talla ?? 0,
    existencias: form.existencias ?? 0,
  });
}

function cerrar() {
  cerrarModal('modalCrearExistenciaUniforme');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la existencia creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearExistenciaUniforme');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearExistenciaUniforme"
    icono="bi-boxes"
    titulo="Existencia Inicial de Talla"
    texto-guardar="Guardar Existencia Inicial"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Uniforme <span class="text-danger">*</span></label>
      <select v-model="form.id_uniforme" class="form-select" @change="form.id_talla = null">
        <option :value="null" disabled>Selecciona un uniforme</option>
        <option v-for="uniforme in uniformesActivos" :key="uniforme.id_uniforme" :value="uniforme.id_uniforme">
          {{ capitalizarTexto(uniforme.nombre) }}
        </option>
      </select>
    </div>
    <div class="row">
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Talla <span class="text-danger">*</span></label>
        <select v-model="form.id_talla" class="form-select" :disabled="form.id_uniforme === null || sinTallasDisponibles">
          <option :value="null" disabled>Selecciona</option>
          <option v-for="talla in tallasDisponibles" :key="talla.id_talla" :value="talla.id_talla">
            {{ talla.nombre }}
          </option>
        </select>
      </div>
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Existencias <span class="text-danger">*</span></label>
        <input v-model.number="form.existencias" type="number" class="form-control" min="0" step="1" placeholder="0" />
      </div>
    </div>
    <div v-if="sinTallasDisponibles" class="form-text text-secondary">
      Este uniforme ya tiene todas las tallas registradas. Usa entradas y salidas para cambiar sus existencias.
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
