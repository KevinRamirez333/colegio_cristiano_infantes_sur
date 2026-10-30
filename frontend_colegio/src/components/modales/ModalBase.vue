<script setup lang="ts">
import AvisoError from '@/components/alertas/AvisoError.vue';

withDefaults(
  defineProps<{
    // Id del elemento .modal (ej. 'modalCrearRol'): lo usan abrirModal()/cerrarModal()
    // y los botones data-bs-dismiss para identificar este modal.
    id: string;
    // Clase de bootstrap-icons para el ícono del título, ej. 'bi-shield-plus'.
    icono: string;
    titulo: string;
    // 'grande' agrega modal-lg (usado por los modales con tabla, ej. permisos).
    tamano?: 'normal' | 'grande';
    error?: string | null;
    guardando?: boolean;
    textoGuardar?: string;
    textoGuardando?: string;
    // El único caso que no tiene par Cancelar/Guardar es PermisosEspecialesUsuario.vue
    // (el guardado ahí ocurre por fila, dentro del propio cuerpo del modal).
    ocultarAccionGuardar?: boolean;
    // Deshabilita "Guardar" por una razón distinta a estar guardando (ej. PermisosRol.vue
    // lo deshabilita también mientras todavía carga el catálogo de permisos), sin cambiar
    // el texto del botón como sí hace `guardando`.
    deshabilitarGuardar?: boolean;
    // El cuerpo se desplaza por dentro y el encabezado y los botones quedan siempre visibles
    // (modal-dialog-scrollable de Bootstrap). Para modales con contenido largo, ej. permisos.
    desplazable?: boolean;
  }>(),
  {
    tamano: 'normal',
    desplazable: false,
    error: null,
    guardando: false,
    textoGuardar: 'Guardar',
    textoGuardando: 'Guardando…',
    ocultarAccionGuardar: false,
    deshabilitarGuardar: false,
  },
);

defineEmits<{
  guardar: [];
}>();
</script>

<template>
  <div class="modal fade" :id="id" tabindex="-1" aria-hidden="true">
    <div
      class="modal-dialog modal-dialog-centered"
      :class="{ 'modal-lg': tamano === 'grande', 'modal-dialog-scrollable': desplazable }"
    >
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi" :class="icono"></i> {{ titulo }}</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />
          <slot />
        </div>

        <div class="modal-footer">
          <button
            v-if="ocultarAccionGuardar"
            type="button"
            class="btn btn-outline-secondary"
            data-bs-dismiss="modal"
          >
            Cerrar
          </button>
          <template v-else>
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" :disabled="guardando">
              Cancelar
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="guardando || deshabilitarGuardar"
              @click="$emit('guardar')"
            >
              {{ guardando ? textoGuardando : textoGuardar }}
            </button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Estilos compartidos por todos los modales del proyecto: antes cada modal Crear
   o Editar los repetía en su propio <style scoped>. Los tokens --bs-primary,
   --bs-dark y --bs-warning vienen de src/assets/tema.css (global), no se
   redeclaran aquí. */
.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.encabezado-oscuro {
  background: var(--bs-dark);
  color: #fff;
  border-bottom: 3px solid var(--bs-warning);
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
</style>
