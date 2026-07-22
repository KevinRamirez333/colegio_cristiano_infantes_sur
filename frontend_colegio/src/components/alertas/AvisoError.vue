<script setup lang="ts">
// A diferencia de AvisoExito.vue (toast flotante que se autooculta y controla su
// propio estado con mostrar()), el error es un mensaje persistente ligado al
// estado del formulario/pantalla del padre: se muestra mientras `mensaje` tenga
// texto y desaparece cuando el padre lo limpia (p. ej. al reintentar la acción).
withDefaults(
  defineProps<{
    mensaje?: string | null;
    // 'pagina': banner con ícono, usado en el cuerpo de las pantallas Gestion*.vue.
    // 'modal': texto compacto, usado dentro del body de los modales Crear*/Editar*.
    variante?: 'pagina' | 'modal';
  }>(),
  {
    mensaje: null,
    variante: 'modal',
  },
);
</script>

<template>
  <div
    v-if="mensaje"
    class="alert alert-danger py-2"
    :class="variante === 'pagina' ? 'd-flex align-items-center gap-2' : 'small'"
    :role="variante === 'pagina' ? 'alert' : undefined"
  >
    <template v-if="variante === 'pagina'">
      <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
      <span>{{ mensaje }}</span>
    </template>
    <template v-else>{{ mensaje }}</template>
  </div>
</template>
