<script setup lang="ts">
import { computed } from 'vue';

// Selector de selección múltiple: un botón que muestra el resumen de lo elegido y, al
// abrirse, una lista de casillas con "Seleccionar todos". Reemplaza a los grupos de
// "burbujas" cuando hay muchas opciones, para que la fila no crezca.
//
// El menú se posiciona con `strategy: fixed` para que no lo recorte un contenedor con
// scroll (por ejemplo un .table-responsive) y no se cierra al marcar una casilla.
interface Opcion {
  valor: string;
  etiqueta: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: string[];
    opciones: Opcion[];
    placeholder?: string;
    maxEtiquetas?: number;
    disabled?: boolean;
  }>(),
  {
    placeholder: 'Selecciona…',
    maxEtiquetas: 2,
    disabled: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [valores: string[]];
}>();

const idBase = `selector-multiple-${Math.random().toString(36).slice(2)}`;

const seleccionados = computed(() => new Set(props.modelValue));
const todosSeleccionados = computed(
  () => props.opciones.length > 0 && props.opciones.every((o) => seleccionados.value.has(o.valor)),
);

// Con pocos elegidos se listan sus nombres; con más, solo la cantidad.
const resumen = computed(() => {
  const elegidas = props.opciones.filter((o) => seleccionados.value.has(o.valor));
  if (elegidas.length === 0) return props.placeholder;
  if (elegidas.length <= props.maxEtiquetas) return elegidas.map((o) => o.etiqueta).join(', ');
  return `${elegidas.length} seleccionados`;
});

function alternar(valor: string) {
  const copia = new Set(seleccionados.value);
  if (copia.has(valor)) {
    copia.delete(valor);
  } else {
    copia.add(valor);
  }
  // Se emite en el orden de las opciones, no en el orden en que se marcaron.
  emit(
    'update:modelValue',
    props.opciones.map((o) => o.valor).filter((v) => copia.has(v)),
  );
}

function alternarTodos() {
  emit('update:modelValue', todosSeleccionados.value ? [] : props.opciones.map((o) => o.valor));
}
</script>

<template>
  <div class="dropdown selector-multiple">
    <button
      type="button"
      class="btn btn-sm btn-outline-secondary dropdown-toggle w-100 text-start"
      :class="{ 'con-seleccion': modelValue.length > 0 }"
      data-bs-toggle="dropdown"
      data-bs-auto-close="outside"
      data-bs-popper-config='{"strategy":"fixed"}'
      aria-expanded="false"
      :disabled="disabled"
    >
      {{ resumen }}
    </button>
    <div class="dropdown-menu p-2">
      <div class="form-check mb-2 pb-2 border-bottom">
        <input
          :id="`${idBase}-todos`"
          class="form-check-input"
          type="checkbox"
          :checked="todosSeleccionados"
          @change="alternarTodos"
        />
        <label class="form-check-label fw-semibold small" :for="`${idBase}-todos`">Seleccionar todos</label>
      </div>
      <div class="lista-opciones">
        <div v-for="opcion in opciones" :key="opcion.valor" class="form-check">
          <input
            :id="`${idBase}-${opcion.valor}`"
            class="form-check-input"
            type="checkbox"
            :checked="seleccionados.has(opcion.valor)"
            @change="alternar(opcion.valor)"
          />
          <label class="form-check-label small" :for="`${idBase}-${opcion.valor}`">{{ opcion.etiqueta }}</label>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.selector-multiple .dropdown-menu {
  min-width: 14rem;
}

.lista-opciones {
  max-height: 14rem;
  overflow-y: auto;
}

.con-seleccion {
  color: var(--bs-primary);
  border-color: var(--bs-primary);
}

.form-check-input {
  border-width: 2px;
  border-color: var(--bs-secondary);
}

.form-check-input:checked {
  background-color: var(--bs-primary);
  border-color: var(--bs-primary);
}
</style>
