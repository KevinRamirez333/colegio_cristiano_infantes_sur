<script setup lang="ts">
import { onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CargoDisponible, DatosNuevoEmpleado, TipoEmpleadoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';

withDefaults(
  defineProps<{
    tipos?: TipoEmpleadoDisponible[];
    cargos?: CargoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    tipos: () => [],
    cargos: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoEmpleado];
}>();

const form = reactive({
  idTipo: null as number | null,
  idCargo: null as number | null,
  nombre: '',
  apellido: '',
  dpi: '',
  nit: '',
  fechaIngreso: '',
  salarioBase: null as number | null,
});

function limpiarFormulario() {
  form.idTipo = null;
  form.idCargo = null;
  form.nombre = '';
  form.apellido = '';
  form.dpi = '';
  form.nit = '';
  form.fechaIngreso = '';
  form.salarioBase = null;
}

function guardar() {
  emit('guardar', {
    id_tipo: form.idTipo,
    id_cargo: form.idCargo,
    nombre: form.nombre,
    apellido: form.apellido,
    dpi: form.dpi,
    nit: form.nit,
    fecha_ingreso: form.fechaIngreso,
    salario_base: form.salarioBase,
  });
}

function cerrar() {
  cerrarModal('modalCrearEmpleado');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos del empleado creado en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearEmpleado');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearEmpleado"
    icono="bi-person-badge"
    titulo="Crear Nuevo Empleado"
    texto-guardar="Guardar Empleado"
    :error="error"
    :guardando="guardando"
    @guardar="guardar"
  >
    <div class="row g-3">
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Nombre <span class="text-danger">*</span></label>
        <input v-model="form.nombre" type="text" class="form-control" placeholder="ej: María" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Apellido <span class="text-danger">*</span></label>
        <input v-model="form.apellido" type="text" class="form-control" placeholder="ej: González" />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Tipo de Empleado <span class="text-danger">*</span></label>
        <select v-model="form.idTipo" class="form-select">
          <option :value="null" disabled>Selecciona un tipo…</option>
          <option v-for="tipo in tipos" :key="tipo.id_tipo" :value="tipo.id_tipo">
            {{ tipo.nombre }}
          </option>
        </select>
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Cargo <span class="text-danger">*</span></label>
        <select v-model="form.idCargo" class="form-select">
          <option :value="null" disabled>Selecciona un cargo…</option>
          <option v-for="cargo in cargos" :key="cargo.id_cargo" :value="cargo.id_cargo">
            {{ cargo.nombre }}
          </option>
        </select>
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">DPI</label>
        <input v-model="form.dpi" type="text" class="form-control" placeholder="ej: 1234567890101" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">NIT</label>
        <input v-model="form.nit" type="text" class="form-control" placeholder="ej: 123456-7" />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Ingreso</label>
        <input v-model="form.fechaIngreso" type="date" class="form-control" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Salario Base <span class="text-danger">*</span></label>
        <input
          v-model.number="form.salarioBase"
          type="number"
          min="0"
          step="0.01"
          class="form-control"
          placeholder="ej: 3500"
        />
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
