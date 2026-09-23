<script setup lang="ts" generic="T">
import { computed, ref } from 'vue';
/*Generacion de una lista  para que aparezca al hacer click en algun campo, 
se realizo asi ya que con una lista tipo flotante que se utilizan en otras 
vistas genera aveces error en que el navegador e intenta guardar ese dato del input
como usuario del sistema.*/
const props = withDefaults(
  defineProps<{
    modelValue: string;
    // Ya filtradas y recortadas por quien lo usa (ver crearBuscadorListado en
    // utils/buscadorListado.ts, que ya limita a 20 sugerencias).
    opciones: T[];
    obtenerTexto: (opcion: T) => string;
    placeholder?: string;
    disabled?: boolean;
    anchoMaximo?: string;
    limite?: number;
  }>(),
  {
    placeholder: '',
    disabled: false,
    limite: 20,
  },
);

const emit = defineEmits<{
  'update:modelValue': [valor: string];
  seleccionar: [opcion: T];
}>();

// A diferencia de un <input list> con <datalist>, este panel lo dibuja y controla
// Vue por completo: no depende de la UI nativa de autocompletado del navegador, que
// es justamente lo que hacía que Chrome mezclara este campo con sus sugerencias de
// credenciales guardadas (ver GestionCalificacion.vue).
const panelAbierto = ref(false);
const soloLectura = ref(true);
const indiceActivo = ref(-1);
const idCampo = `campo-autocompletado-${Math.random().toString(36).slice(2)}`;
const idPanel = `${idCampo}-panel`;
let temporizadorBlur: ReturnType<typeof setTimeout> | null = null;

const opcionesVisibles = computed(() => props.opciones.slice(0, props.limite));

function alEscribir(evento: Event) {
  emit('update:modelValue', (evento.target as HTMLInputElement).value);
  panelAbierto.value = true;
  indiceActivo.value = -1;
}

function alEnfocar() {
  panelAbierto.value = true;
  indiceActivo.value = -1;
}

// Cierra el panel cuando el foco se pierde por cualquier motivo que no sea elegir
// una opción (esas usan @mousedown.prevent, que evita este blur por completo).
// El retraso solo cubre el caso de clic fuera del componente.
function alPerderFoco() {
  temporizadorBlur = setTimeout(() => {
    panelAbierto.value = false;
    indiceActivo.value = -1;
  }, 150);
}

function elegir(opcion: T) {
  if (temporizadorBlur) {
    clearTimeout(temporizadorBlur);
    temporizadorBlur = null;
  }
  emit('seleccionar', opcion);
  panelAbierto.value = false;
  indiceActivo.value = -1;
}

function alPresionarTecla(evento: KeyboardEvent) {
  if (evento.key === 'ArrowDown') {
    evento.preventDefault();
    panelAbierto.value = true;
    if (opcionesVisibles.value.length === 0) return;
    indiceActivo.value = (indiceActivo.value + 1) % opcionesVisibles.value.length;
  } else if (evento.key === 'ArrowUp') {
    evento.preventDefault();
    panelAbierto.value = true;
    if (opcionesVisibles.value.length === 0) return;
    indiceActivo.value = indiceActivo.value <= 0 ? opcionesVisibles.value.length - 1 : indiceActivo.value - 1;
  } else if (evento.key === 'Enter') {
    if (panelAbierto.value && indiceActivo.value >= 0) {
      const opcion = opcionesVisibles.value[indiceActivo.value];
      if (opcion) {
        evento.preventDefault();
        elegir(opcion);
      }
    }
  } else if (evento.key === 'Escape') {
    panelAbierto.value = false;
    indiceActivo.value = -1;
  }
}
</script>

<template>
  <div class="campo-autocompletado position-relative" :style="{ maxWidth: anchoMaximo ?? 'none' }">
    <input
      :id="idCampo"
      :name="idCampo"
      :value="modelValue"
      @input="alEscribir"
      @focus="soloLectura = false; alEnfocar()"
      @blur="soloLectura = true; alPerderFoco()"
      @keydown="alPresionarTecla"
      type="search"
      class="form-control"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="soloLectura"
      autocomplete="new-password"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      data-form-type="other"
      data-lpignore="true"
      data-1p-ignore
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="panelAbierto && opcionesVisibles.length > 0"
      aria-haspopup="listbox"
      :aria-controls="idPanel"
      :aria-activedescendant="indiceActivo >= 0 ? `${idCampo}-opcion-${indiceActivo}` : undefined"
    />
    <ul
      v-if="panelAbierto && opcionesVisibles.length > 0"
      :id="idPanel"
      role="listbox"
      class="panel-opciones list-group position-absolute w-100 shadow-sm mb-0"
    >
      <li
        v-for="(opcion, indice) in opcionesVisibles"
        :id="`${idCampo}-opcion-${indice}`"
        :key="indice"
        role="option"
        :aria-selected="indice === indiceActivo"
        class="list-group-item list-group-item-action"
        :class="{ active: indice === indiceActivo }"
        @mousedown.prevent="elegir(opcion)"
      >
        {{ obtenerTexto(opcion) }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.panel-opciones {
  top: 100%;
  left: 0;
  z-index: 1050;
  max-height: 240px;
  overflow-y: auto;
}

.panel-opciones .list-group-item {
  cursor: pointer;
}

.panel-opciones .list-group-item.active {
  background-color: var(--bs-primary);
  border-color: var(--bs-primary);
}

.campo-autocompletado .form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
