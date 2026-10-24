<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CargoDisponible, DatosNuevoEmpleado, TipoEmpleadoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { soloAlfanumerico, soloDigitos } from '@/utils/validacionNumerica';

withDefaults(
  defineProps<{
    tipos?: TipoEmpleadoDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    tipos: () => [],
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
  direccion: '',
  telefono: '',
  fechaIngreso: '',
  salarioBase: null as number | null,
});

// Solo se muestran los cargos vinculados al tipo de empleado elegido (ver
// GestionTipoEmpleado.vue → "Cargos vinculados"). Se recarga cada vez que el
// usuario cambia el tipo desde el <select> (@change, no un watch: así no se
// dispara al precargar el formulario en el modal de edición).
const cargosDelTipo = ref<CargoDisponible[]>([]);

async function cargarCargosDelTipo(idTipo: number | null) {
  cargosDelTipo.value = [];
  if (!idTipo) {
    return;
  }
  try {
    const response = await api.get(`/tipos-empleado/${idTipo}/cargos`);
    cargosDelTipo.value = (response.data as CargoDisponible[]).filter((c) => c.estado === 'activo');
  } catch (err) {
    // El selector de cargo simplemente queda vacío; no bloquea el resto del formulario.
  }
}

function onCambiarTipo() {
  form.idCargo = null;
  cargarCargosDelTipo(form.idTipo);
}

function limpiarFormulario() {
  form.idTipo = null;
  form.idCargo = null;
  form.nombre = '';
  form.apellido = '';
  form.dpi = '';
  form.nit = '';
  form.direccion = '';
  form.telefono = '';
  form.fechaIngreso = '';
  form.salarioBase = null;
  cargosDelTipo.value = [];
}

function onInputDpi() {
  form.dpi = soloDigitos(form.dpi, 13);
}

function onInputTelefono() {
  form.telefono = soloDigitos(form.telefono, 8);
}

function onInputNit() {
  form.nit = soloAlfanumerico(form.nit, 13);
}

function guardar() {
  emit('guardar', {
    id_tipo: form.idTipo,
    id_cargo: form.idCargo,
    nombre: form.nombre,
    apellido: form.apellido,
    dpi: form.dpi,
    nit: form.nit,
    direccion: form.direccion,
    telefono: form.telefono,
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
        <select v-model="form.idTipo" class="form-select" @change="onCambiarTipo">
          <option :value="null" disabled>Selecciona un tipo…</option>
          <option v-for="tipo in tipos" :key="tipo.id_tipo" :value="tipo.id_tipo">
            {{ tipo.nombre }}
          </option>
        </select>
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Cargo <span class="text-danger">*</span></label>
        <select v-model="form.idCargo" class="form-select" :disabled="!form.idTipo">
          <option :value="null" disabled>
            {{ form.idTipo ? 'Selecciona un cargo…' : 'Primero selecciona un tipo de empleado…' }}
          </option>
          <option v-for="cargo in cargosDelTipo" :key="cargo.id_cargo" :value="cargo.id_cargo">
            {{ cargo.nombre }}
          </option>
        </select>
        <div v-if="form.idTipo && cargosDelTipo.length === 0" class="form-text">
          Este tipo de empleado no tiene cargos vinculados. Ve a Tipos de Empleado para vincular alguno.
        </div>
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">DPI <span class="text-danger">*</span></label>
        <input
          v-model="form.dpi"
          type="text"
          inputmode="numeric"
          maxlength="13"
          class="form-control"
          placeholder="13 dígitos, ej: 1234567890101"
          @input="onInputDpi"
        />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">NIT</label>
        <input
          v-model="form.nit"
          type="text"
          maxlength="13"
          class="form-control"
          placeholder="Opcional. Letras y números, máx. 13, ej: 1234567K"
          @input="onInputNit"
        />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Dirección <span class="text-danger">*</span></label>
        <input v-model="form.direccion" type="text" class="form-control" placeholder="ej: 3a avenida 5-10 zona 1" />
      </div>
      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Teléfono <span class="text-danger">*</span></label>
        <input
          v-model="form.telefono"
          type="text"
          inputmode="numeric"
          maxlength="8"
          class="form-control"
          placeholder="8 dígitos, ej: 55555555"
          @input="onInputTelefono"
        />
      </div>

      <div class="col-md-6">
        <label class="etiqueta-campo form-label">Fecha de Ingreso <span class="text-danger">*</span></label>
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
