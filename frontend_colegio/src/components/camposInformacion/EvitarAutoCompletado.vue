<script setup lang="ts">
// Truco de "campos señuelo": Chrome busca en toda la página un par de campos que
// parezcan usuario+contraseña para ofrecer autocompletar/guardar credenciales, y si no
// encuentra uno obvio, a veces termina eligiendo el campo de texto que menos pinta tiene
// (ej. la última nota de una materia). Poniendo ARRIBA de todo un par real (con
// autocomplete="username"/"new-password") le damos un candidato perfecto para que se
// quede con ese y no siga buscando en el resto del formulario.
//
// Importante: NO se puede usar display:none ni visibility:hidden — los navegadores
// ignoran el autocompletado en campos que consideran "no visibles" de esa forma, lo que
// anularía el truco. Se ocultan visualmente con la técnica ".sr-only" (1px, recortado,
// fuera de flujo) en vez de eso, que sigue contando como "visible" para el navegador.
</script>

<template>
  <div class="campos-senuelo" aria-hidden="true">
    <input type="text" name="username" autocomplete="username" tabindex="-1" />
    <input type="password" name="password" autocomplete="new-password" tabindex="-1" />
  </div>
</template>

<style scoped>
.campos-senuelo {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
