<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import type { DatosNuevoPrecioInscripcion, GradoConNivel, NivelOpcion } from './tipos';

const props = withDefaults(
  defineProps<{
    grados: GradoConNivel[];
    niveles: NivelOpcion[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPrecioInscripcion];
}>();

const form = reactive({
  aplicarANivel: false,
  idGrado: null as number | null,
  idNivel: null as number | null,
  monto: null as number | null,
});

// Al alternar el modo, se limpia la selección anterior (grado/nivel) para no guardar
// por accidente una combinación que ya no se ve en el formulario.
function alternarModo() {
  form.idGrado = null;
  form.idNivel = null;
}

function limpiarFormulario() {
  form.aplicarANivel = false;
  form.idGrado = null;
  form.idNivel = null;
  form.monto = null;
}

const gradosDelNivelElegido = () =>
  form.idNivel === null ? [] : props.grados.filter((g) => g.id_nivel === form.idNivel);

function puedeGuardar(): boolean {
  if (form.monto === null || Number(form.monto) < 0) return false;
  if (form.aplicarANivel) return form.idNivel !== null && gradosDelNivelElegido().length > 0;
  return form.idGrado !== null;
}

function guardar() {
  if (!puedeGuardar()) return;

  const monto = Number(form.monto);
  const lineas = form.aplicarANivel
    ? gradosDelNivelElegido().map((g) => ({ id_grado: g.id_grado, monto }))
    : [{ id_grado: form.idGrado as number, monto }];

  emit('guardar', { lineas });
}

function cerrar() {
  cerrarModal('modalCrearPrecioInscripcion');
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPrecioInscripcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPrecioInscripcion"
    icono="bi-cash-coin"
    titulo="Nuevo Precio de Inscripción"
    texto-guardar="Guardar Precio"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar()"
    @guardar="guardar"
  >
    <div class="mb-3">
      <div class="form-check form-switch">
        <input
          id="switchAplicarNivel"
          v-model="form.aplicarANivel"
          class="form-check-input"
          type="checkbox"
          role="switch"
          @change="alternarModo"
        />
        <label class="form-check-label small" for="switchAplicarNivel">
          ¿Desea aplicar este monto de inscripción a todo un nivel educativo?
        </label>
      </div>
    </div>

    <div v-if="!form.aplicarANivel" class="mb-3">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model.number="form.idGrado" class="form-select">
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="grado in grados" :key="grado.id_grado" :value="grado.id_grado">
          {{ grado.nombre }} ({{ grado.nivel }})
        </option>
      </select>
    </div>

    <div v-else class="mb-3">
      <label class="etiqueta-campo form-label">Nivel Educativo <span class="text-danger">*</span></label>
      <select v-model.number="form.idNivel" class="form-select">
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="nivel in niveles" :key="nivel.id_nivel" :value="nivel.id_nivel">
          {{ nivel.nombre }}
        </option>
      </select>
      <div class="form-text">
        Se guardará este mismo monto para los {{ gradosDelNivelElegido().length }} grado(s) de ese nivel,
        sobrescribiendo el precio que tuvieran configurado.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto (Q) <span class="text-danger">*</span></label>
      <input v-model.number="form.monto" type="number" min="0" step="0.01" class="form-control" />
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
