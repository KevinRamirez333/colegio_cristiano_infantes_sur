<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CargoDisponible, CargoTipoEmpleado, DatosAsignarCargo, DatosDesactivarCargo, TipoEmpleado } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    tipoEmpleado: TipoEmpleado | null;
    catalogo: CargoDisponible[];
    vinculados: CargoTipoEmpleado[];
    cargando?: boolean;
    guardando?: boolean;
    idDesactivando?: number | null;
    error?: string | null;
  }>(),
  {
    cargando: false,
    guardando: false,
    idDesactivando: null,
    error: null,
  },
);

const emit = defineEmits<{
  asignar: [datos: DatosAsignarCargo];
  desactivar: [datos: DatosDesactivarCargo];
}>();

const idCargoElegido = ref<number | null>(null);
const textoCargoBuscado = ref('');

// Solo se puede elegir del catálogo un cargo activo que el tipo de empleado no
// tenga ya vinculado. Si tuvo un vínculo y quedó inactivo, sigue apareciendo
// aquí: volver a elegirlo desde este selector es lo que lo reactiva.
const catalogoDisponible = computed(() =>
  props.catalogo.filter(
    (cargo) =>
      cargo.estado === 'activo' &&
      !props.vinculados.some((v) => v.id_cargo === cargo.id_cargo && v.estado === 'activo'),
  ),
);

// Un vínculo inactivo ya no aplica (equivale a desvinculado) y no tiene ninguna
// acción posible desde esta tabla, así que se oculta. Para volver a vincularlo
// se reasigna desde "Vincular cargo" (ver catalogoDisponible arriba).
const vinculadosActivos = computed(() => props.vinculados.filter((v) => v.estado === 'activo'));

// El nombre del cargo es único en la BD (uq_cargo), así que sirve como texto de
// búsqueda sin riesgo de ambigüedad entre dos opciones iguales.
watch(textoCargoBuscado, (texto) => {
  const cargo = catalogoDisponible.value.find((c) => c.nombre === texto);
  idCargoElegido.value = cargo ? cargo.id_cargo : null;
});

function asignar() {
  if (!props.tipoEmpleado || !idCargoElegido.value) {
    return;
  }
  emit('asignar', {
    id_tipo: props.tipoEmpleado.id_tipo,
    id_cargo: idCargoElegido.value,
  });
  idCargoElegido.value = null;
  textoCargoBuscado.value = '';
}

function desactivar(idCargo: number) {
  if (!props.tipoEmpleado) {
    return;
  }
  emit('desactivar', { id_tipo: props.tipoEmpleado.id_tipo, id_cargo: idCargo });
}

function cerrar() {
  cerrarModal('modalCargosDeTipoEmpleado');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCargosDeTipoEmpleado"
    icono="bi-briefcase"
    titulo="Cargos del Tipo de Empleado"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Tipo de Empleado</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ tipoEmpleado?.nombre }}</p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando cargos vinculados…</div>
    <template v-else>
      <div class="table-responsive mb-4">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Cargo</th>
              <th class="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody v-if="vinculadosActivos.length === 0">
            <tr>
              <td colspan="2" class="text-center text-secondary py-3">
                Este tipo de empleado no tiene cargos vinculados.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="cargo in vinculadosActivos" :key="cargo.id_cargo">
              <td class="fw-semibold text-dark">{{ cargo.nombre }}</td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Desvincular"
                  :disabled="idDesactivando === cargo.id_cargo"
                  @click="desactivar(cargo.id_cargo)"
                >
                  <i class="bi bi-slash-circle"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="agregar-excepcion p-3 rounded-3">
        <h3 class="titulo-seccion mb-2">Vincular cargo</h3>
        <div class="row g-2 align-items-end">
          <div class="col-8 col-md-9">
            <label class="etiqueta-campo form-label">Cargo</label>
            <input
              v-model="textoCargoBuscado"
              list="listaCargosDisponibles"
              type="text"
              class="form-control"
              placeholder="Escribe para buscar un cargo…"
              autocomplete="off"
            />
            <datalist id="listaCargosDisponibles">
              <option v-for="cargo in catalogoDisponible" :key="cargo.id_cargo" :value="cargo.nombre" />
            </datalist>
          </div>
          <div class="col-4 col-md-3 text-md-end">
            <button
              type="button"
              class="btn btn-primary w-100"
              :disabled="!idCargoElegido || guardando"
              @click="asignar"
            >
              {{ guardando ? 'Vinculando…' : 'Vincular' }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. .btn-primary y
   .btn-outline-secondary sí siguen aquí: a diferencia de los demás modales, este
   los usa dentro del cuerpo (botones "Vincular" y "Desvincular"), no en el footer. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.titulo-seccion {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.agregar-excepcion {
  background: var(--bs-primary-bg-subtle);
  border: 1px solid var(--bs-primary-border-subtle);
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

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
