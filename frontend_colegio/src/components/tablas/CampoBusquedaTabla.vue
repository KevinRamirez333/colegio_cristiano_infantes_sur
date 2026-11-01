<script setup lang="ts">
import { ref } from 'vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';

withDefaults(
  defineProps<{
    modelValue: string;
    placeholder: string;
    anchoMaximo?: string;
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
// Además se incluye EvitarAutoCompletado justo antes del campo: un par usuario+contraseña
// "señuelo" que Chrome prefiere para ofrecer credenciales, en vez de rellenar el buscador.
const soloLectura = ref(true);
const idCampo = `campo-busqueda-${Math.random().toString(36).slice(2)}`;
</script>

<template>
  <!-- El señuelo va fuera del input-group: como primer hijo le quitaría el borde redondeado al ícono. -->
  <div class="w-100" :style="{ maxWidth: anchoMaximo ?? '280px' }">
    <EvitarAutoCompletado />
    <div class="input-group">
    <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
    <input
      :id="idCampo"
      :name="idCampo"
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
      aria-autocomplete="none"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      data-form-type="other"
      data-lpignore="true"
      data-1p-ignore
    />
    </div>
  </div>
</template>
