<script setup lang="ts">
import { ref } from 'vue';

withDefaults(
  defineProps<{
    modelValue: string;
    placeholder: string;
    anchoMaximo?: string;
    // Id de un <datalist> externo, para reusar este mismo campo como buscador tipo
    // combobox (ver GestionCalificacion.vue) y no solo como filtro de tabla.
    list?: string;
    disabled?: boolean;
  }>(),
  {
    disabled: false,
  },
);

defineEmits<{
  'update:modelValue': [valor: string];
}>();

// autocomplete="off" no basta: Chrome lo ignora en cualquier campo de texto de
// un sitio donde haya credenciales guardadas y ofrece el usuario del login como
// sugerencia manual (el ícono de llave), sin importar el atributo. Esto es
// intencional de Chrome (no se puede apagar del todo desde HTML), pero se puede
// reducir: arrancar en solo lectura evita el autocompletado automático, y un
// id/name único por instancia (en vez de uno fijo repetido en las 24 pantallas)
// más las pistas de "esto es un buscador, no un login" (role, aria-autocomplete)
// le quitan señales a Chrome para que lo asocie con el campo de usuario.
const soloLectura = ref(true);
const idCampo = `campo-busqueda-${Math.random().toString(36).slice(2)}`;
</script>

<template>
  <div class="input-group" :style="{ maxWidth: anchoMaximo ?? '280px' }">
    <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
    <input
      :id="idCampo"
      :name="idCampo"
      :list="list"
      :value="modelValue"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @focus="soloLectura = false"
      @blur="soloLectura = true"
      type="search"
      role="searchbox"
      class="form-control"
      :placeholder="placeholder"
      :readonly="soloLectura"
      :disabled="disabled"
      autocomplete="off"
      :aria-autocomplete="list ? 'list' : 'none'"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      data-form-type="other"
      data-lpignore="true"
      data-1p-ignore
    />
  </div>
</template>
