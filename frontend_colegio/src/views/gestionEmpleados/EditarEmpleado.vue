<script setup lang="ts">
import { reactive, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { CargoDisponible, DatosEdicionEmpleado, Empleado, TipoEmpleadoDisponible } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    empleado: Empleado | null;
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
  guardar: [datos: DatosEdicionEmpleado];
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

// Precarga el formulario cada vez que se selecciona un empleado distinto para editar.
// fecha_ingreso llega como fecha/hora completa (el driver de MySQL serializa DATE como
// Date), por eso se recorta a los primeros 10 caracteres (yyyy-MM-dd) que espera <input type="date">.
watch(
  () => props.empleado,
  (empleado) => {
    form.idTipo = empleado?.id_tipo ?? null;
    form.idCargo = empleado?.id_cargo ?? null;
    form.nombre = empleado?.nombre ?? '';
    form.apellido = empleado?.apellido ?? '';
    form.dpi = empleado?.dpi ?? '';
    form.nit = empleado?.nit ?? '';
    form.fechaIngreso = empleado?.fecha_ingreso ? String(empleado.fecha_ingreso).slice(0, 10) : '';
    form.salarioBase = empleado?.salario_base ?? null;
  },
  { immediate: true },
);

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
    fecha_ingreso: form.fechaIngreso,
    salario_base: form.salarioBase,
  });
}

function cerrar() {
  cerrarModal('modalEditarEmpleado');
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalEditarEmpleado" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-pencil-square"></i> Editar Empleado</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />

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
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="guardando">
            Cancelar
          </button>
          <button type="button" class="btn btn-primary" :disabled="guardando" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar Cambios' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Hereda los tokens --bs-primary / --bs-dark / --bs-warning remapeados en GestionEmpleado.vue
   (este modal siempre se monta dentro de .pagina-empleados). Solo se redeclaran aquí las reglas
   que Bootstrap resuelve por componente y que el aislamiento de <style scoped> no deja heredar. */
.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.encabezado-oscuro {
  background: var(--bs-dark);
  color: #fff;
  border-bottom: 3px solid var(--bs-warning);
}

.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
