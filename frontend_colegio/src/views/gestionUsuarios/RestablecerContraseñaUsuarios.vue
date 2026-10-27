<script setup lang="ts">
import { reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosRestablecerContrasena, Usuario } from './tipos';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    usuario: Usuario | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosRestablecerContrasena];
}>();

const form = reactive({
  password: '',
  motivo: '',
});

// Limpia lo escrito cada vez que se selecciona un usuario distinto.
watch(
  () => props.usuario,
  () => {
    form.password = '';
    form.motivo = '';
  },
);

function guardar() {
  if (!props.usuario) {
    return;
  }
  emit('guardar', {
    id_usuario: props.usuario.id_usuario,
    password: form.password,
    motivo: form.motivo.trim(),
  });
}

function cerrar() {
  cerrarModal('modalRestablecerContrasena');
  form.password = '';
  form.motivo = '';
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalRestablecerContrasena"
    icono="bi-key"
    titulo="Restablecer Contraseña"
    texto-guardar="Actualizar Contraseña"
    texto-guardando="Actualizando…"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!form.password || !form.motivo.trim()"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Usuario</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ usuario?.nombre_usuario }} ({{ usuario?.nombre }} {{ usuario?.apellido }})
      </p>
    </div>
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Nueva Contraseña</label>
      <input
        v-model="form.password"
        type="password"
        class="form-control"
        placeholder="Nueva contraseña (mínimo 12 caracteres)"
      />
    </div>
    <div class="mb-0">
      <label class="etiqueta-campo form-label">Motivo del restablecimiento <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. el usuario olvidó su contraseña"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y de quién restableció la contraseña.</div>
    </div>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos ahora los resuelve ModalBase.vue. Aquí solo queda
   lo específico del contenido de este formulario. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
