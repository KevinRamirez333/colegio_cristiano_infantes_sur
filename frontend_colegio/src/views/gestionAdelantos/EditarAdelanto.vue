<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import type { Adelanto, DatosEdicionAdelanto, EmpleadoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    adelanto: Adelanto | null;
    empleados?: EmpleadoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    empleados: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionAdelanto];
}>();

const form = reactive({
  montoTotal: null as number | null,
  fecha: '',
  motivo: '',
});

function textoDeEmpleado(empleado: { nombre: string; apellido: string; id_empleado: number }) {
  return `${empleado.nombre} ${empleado.apellido} — #${empleado.id_empleado}`;
}

const empleadosDisponibles = computed(() => props.empleados);

const {
  textoBuscado: textoEmpleadoBuscado,
  idElegido: idEmpleadoElegido,
  opcionesFiltradas,
} = crearBuscadorListado(empleadosDisponibles, (e) => e.id_empleado, textoDeEmpleado);

// fecha llega como fecha/hora completa (el driver de MySQL serializa DATE como Date),
// por eso se recorta a los primeros 10 caracteres (yyyy-MM-dd) que espera <input type="date">.
function cargarFormulario(adelanto: Adelanto | null) {
  form.montoTotal = adelanto ? Number(adelanto.monto_total) : null;
  form.fecha = adelanto?.fecha ? String(adelanto.fecha).slice(0, 10) : '';
  form.motivo = adelanto?.motivo ?? '';
  textoEmpleadoBuscado.value = adelanto ? textoDeEmpleado(adelanto) : '';
}

// Precarga el formulario cada vez que se selecciona un adelanto distinto para editar.
watch(() => props.adelanto, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo adelanto (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.adelanto para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.adelanto);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarAdelanto');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.adelanto) {
    return;
  }
  emit('guardar', {
    id_adelanto: props.adelanto.id_adelanto,
    id_empleado: idEmpleadoElegido.value,
    monto_total: form.montoTotal,
    fecha: form.fecha,
    motivo: form.motivo.trim(),
  });
}

function cerrar() {
  cerrarModal('modalEditarAdelanto');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarAdelanto"
    icono="bi-pencil-square"
    titulo="Editar Adelanto"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Empleado <span class="text-danger">*</span></label>
      <input
        v-model="textoEmpleadoBuscado"
        list="listaEmpleadosParaEditarAdelanto"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un empleado…"
        autocomplete="off"
      />
      <datalist id="listaEmpleadosParaEditarAdelanto">
        <option
          v-for="empleado in opcionesFiltradas"
          :key="empleado.id_empleado"
          :value="textoDeEmpleado(empleado)"
        />
      </datalist>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto <span class="text-danger">*</span></label>
      <input
        v-model.number="form.montoTotal"
        type="number"
        min="0.01"
        step="0.01"
        class="form-control"
        placeholder="ej: 1000"
      />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha <span class="text-danger">*</span></label>
      <input v-model="form.fecha" type="date" class="form-control" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Motivo <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="255"
        placeholder="ej: gastos médicos del empleado"
        autocomplete="off"
      ></textarea>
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
