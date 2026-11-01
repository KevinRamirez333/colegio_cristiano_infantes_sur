<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import type { DatosNuevoAdelanto, EmpleadoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';
import CampoFechaConAtraso from '@/components/camposInformacion/CampoFechaConAtraso.vue';

const props = withDefaults(
  defineProps<{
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
  guardar: [datos: DatosNuevoAdelanto];
}>();

const form = reactive({
  montoTotal: null as number | null,
  fecha: fechaLocalHoy(),
  motivo: '',
  motivoBitacora: '',
});

const fechaNoEsHoy = computed(() => !!form.fecha && form.fecha !== fechaLocalHoy());

// El CampoAutocompletado deja escribir y filtrar entre muchos empleados sin
// necesidad de un componente de búsqueda propio (mismo patrón que CrearUsuario.vue).
function textoDeEmpleado(empleado: EmpleadoDisponible) {
  return `${empleado.nombre} ${empleado.apellido} — #${empleado.id_empleado}`;
}

const empleadosDisponibles = computed(() => props.empleados);

const {
  textoBuscado: textoEmpleadoBuscado,
  idElegido: idEmpleadoElegido,
  opcionesFiltradas,
  limpiar: limpiarBusquedaEmpleado,
} = crearBuscadorListado(empleadosDisponibles, (e) => e.id_empleado, textoDeEmpleado);

function limpiarFormulario() {
  form.montoTotal = null;
  form.fecha = fechaLocalHoy();
  form.motivo = '';
  form.motivoBitacora = '';
  limpiarBusquedaEmpleado();
}

function guardar() {
  emit('guardar', {
    id_empleado: idEmpleadoElegido.value,
    monto_total: form.montoTotal,
    fecha: form.fecha,
    motivo: form.motivo.trim(),
    // Solo se manda cuando la fecha no es hoy; con la fecha de hoy no hace falta.
    motivo_bitacora: fechaNoEsHoy.value ? form.motivoBitacora.trim() : '',
  });
}

function cerrar() {
  cerrarModal('modalCrearAdelanto');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del adelanto creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearAdelanto');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearAdelanto"
    icono="bi-plus-circle"
    titulo="Nuevo Adelanto"
    texto-guardar="Guardar Adelanto"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Empleado <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoEmpleadoBuscado"
        :opciones="opcionesFiltradas"
        :obtener-texto="textoDeEmpleado"
        placeholder="Escribe para buscar un empleado…"
        @seleccionar="textoEmpleadoBuscado = textoDeEmpleado($event)"
      />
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

    <CampoFechaConAtraso v-model:fecha="form.fecha" v-model:motivo="form.motivoBitacora" />

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Razón del adelanto <span class="text-danger">*</span></label>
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
