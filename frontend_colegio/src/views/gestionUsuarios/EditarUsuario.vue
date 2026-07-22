<script setup lang="ts">
import { reactive, watch } from 'vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import type { DatosEdicionUsuario, RolDisponible, Usuario } from './tipos';
import { cerrarModal } from './utilidadesModal';

const props = withDefaults(
  defineProps<{
    usuario: Usuario | null;
    roles?: RolDisponible[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    roles: () => [],
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosEdicionUsuario];
}>();

const form = reactive({
  nombreUsuario: '',
  idRol: null as number | null,
});

// Precarga el formulario cada vez que se selecciona un usuario distinto para editar.
watch(
  () => props.usuario,
  (usuario) => {
    form.nombreUsuario = usuario?.nombre_usuario ?? '';
    form.idRol = usuario?.id_rol ?? null;
  },
  { immediate: true },
);

function guardar() {
  if (!props.usuario) {
    return;
  }
  emit('guardar', {
    id_usuario: props.usuario.id_usuario,
    nombre_usuario: form.nombreUsuario,
    id_rol: form.idRol,
  });
}

function cerrar() {
  cerrarModal('modalEditarUsuario');
}

defineExpose({ cerrar });
</script>

<template>
  <div class="modal fade" id="modalEditarUsuario" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header encabezado-oscuro">
          <h2 class="fuente-marca fs-6 mb-0"><i class="bi bi-pencil-square"></i> Editar Usuario</h2>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
        </div>

        <div class="modal-body">
          <AvisoError :mensaje="error" />

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Usuario <span class="text-danger">*</span></label>
            <input v-model="form.nombreUsuario" type="text" class="form-control" placeholder="ej: jmartinez" />
          </div>

          <div class="mb-3">
            <label class="etiqueta-campo form-label">Rol <span class="text-danger">*</span></label>
            <select v-model="form.idRol" class="form-select">
              <option :value="null" disabled>Selecciona un rol…</option>
              <option v-for="rol in roles" :key="rol.id_rol" :value="rol.id_rol">
                {{ rol.nombre }}
              </option>
            </select>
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
/* Hereda los tokens --bs-primary / --bs-dark / --bs-warning remapeados en gestionUsuarios.vue
   (este modal siempre se monta dentro de .pagina-usuarios). Solo se redeclaran aquí las reglas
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

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
