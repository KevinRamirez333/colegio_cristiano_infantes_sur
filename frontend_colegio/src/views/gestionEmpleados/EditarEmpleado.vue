<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CargoDisponible, DatosEdicionEmpleado, Empleado, TipoEmpleadoDisponible } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { soloAlfanumerico, soloDigitos } from '@/utils/validacionNumerica';

const props = withDefaults(
  defineProps<{
    empleado: Empleado | null;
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
  guardar: [datos: DatosEdicionEmpleado];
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
  motivoCambio: '',
});

// El motivo solo se pide si el salario base cambió: afecta las planillas que se generen después.
const salarioCambio = computed(
  () => props.empleado !== null && Number(form.salarioBase) !== Number(props.empleado.salario_base),
);

// Solo se muestran los cargos vinculados al tipo de empleado elegido (ver
// GestionTipoEmpleado.vue → "Cargos vinculados").
const cargosDelTipo = ref<CargoDisponible[]>([]);

async function cargarCargosDelTipo(idTipo: number | null, cargoActualId?: number | null, cargoActualNombre?: string | null) {
  cargosDelTipo.value = [];
  if (!idTipo) {
    return;
  }
  try {
    const response = await api.get(`/tipos-empleado/${idTipo}/cargos`);
    const activos = (response.data as CargoDisponible[]).filter((c) => c.estado === 'activo');
    // El cargo actual del empleado puede no estar vinculado a su tipo todavía
    // (datos cargados antes de que existiera esta vinculación): se agrega igual
    // como opción para no perder la selección existente al editar.
    if (cargoActualId && !activos.some((c) => c.id_cargo === cargoActualId)) {
      activos.push({ id_cargo: cargoActualId, nombre: cargoActualNombre ?? '', estado: 'activo' });
    }
    cargosDelTipo.value = activos;
  } catch (err) {
    // El selector de cargo simplemente queda vacío; no bloquea el resto del formulario.
  }
}

// @change en el <select>, no un watch sobre form.idTipo: así solo reacciona cuando
// el usuario cambia el tipo a mano, sin dispararse cuando la precarga de abajo
// asigna form.idTipo por script al abrir el modal con un empleado distinto.
function onCambiarTipo() {
  form.idCargo = null;
  cargarCargosDelTipo(form.idTipo);
}

// fecha_ingreso llega como fecha/hora completa (el driver de MySQL serializa DATE como
// Date), por eso se recorta a los primeros 10 caracteres (yyyy-MM-dd) que espera <input type="date">.
function cargarFormulario(empleado: Empleado | null) {
  form.idTipo = empleado?.id_tipo ?? null;
  form.idCargo = empleado?.id_cargo ?? null;
  form.nombre = empleado?.nombre ?? '';
  form.apellido = empleado?.apellido ?? '';
  form.dpi = empleado?.dpi ?? '';
  form.nit = empleado?.nit ?? '';
  form.direccion = empleado?.direccion ?? '';
  form.telefono = empleado?.telefono ?? '';
  form.fechaIngreso = empleado?.fecha_ingreso ? String(empleado.fecha_ingreso).slice(0, 10) : '';
  form.salarioBase = empleado?.salario_base ?? null;
  form.motivoCambio = '';
  cargarCargosDelTipo(empleado?.id_tipo ?? null, empleado?.id_cargo, empleado?.cargo);
}

// Precarga el formulario cada vez que se selecciona un empleado distinto para editar.
watch(() => props.empleado, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo empleado (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.empleado para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.empleado);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarEmpleado');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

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
  if (!props.empleado) {
    return;
  }
  emit('guardar', {
    id_empleado: props.empleado.id_empleado,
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
    motivo_bitacora: salarioCambio.value ? form.motivoCambio.trim() : '',
  });
}

function cerrar() {
  cerrarModal('modalEditarEmpleado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarEmpleado"
    icono="bi-pencil-square"
    titulo="Editar Empleado"
    texto-guardar="Guardar Cambios"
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

      <div v-if="salarioCambio" class="col-12">
        <label class="etiqueta-campo form-label">Motivo del cambio de salario <span class="text-danger">*</span></label>
        <textarea
          v-model="form.motivoCambio"
          class="form-control"
          rows="2"
          maxlength="500"
          placeholder="Ej. aumento por antigüedad"
          autocomplete="off"
        ></textarea>
        <div class="form-text">Queda registro de este motivo y de quién hizo el cambio.</div>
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
