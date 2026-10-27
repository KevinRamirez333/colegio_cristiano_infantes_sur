<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { DatosEdicionUsuario, RolDisponible, Usuario } from './tipos';
import { cerrarModal } from '@/utils/modal';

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
  email: '',
  idRol: null as number | null,
  motivoCambioRol: '',
});

function cargarFormulario(usuario: Usuario | null) {
  form.nombreUsuario = usuario?.nombre_usuario ?? '';
  form.email = usuario?.email ?? '';
  form.idRol = usuario?.id_rol ?? null;
  form.motivoCambioRol = '';
}

// Cambiar el rol de un usuario exige justificarlo; el resto de campos no.
const rolCambio = computed(() => (props.usuario?.id_rol ?? null) !== form.idRol);

// Precarga el formulario cada vez que se selecciona un usuario distinto para editar.
watch(() => props.usuario, cargarFormulario, { immediate: true });

// Si se reabre el modal para el mismo usuario (misma referencia, el watch de arriba
// no se dispara), se vuelve a cargar desde props.usuario para descartar cualquier
// cambio sin guardar de una apertura anterior.
function recargarAlAbrir() {
  cargarFormulario(props.usuario);
}
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalEditarUsuario');
  elementoModal?.addEventListener('show.bs.modal', recargarAlAbrir);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', recargarAlAbrir);
});

function guardar() {
  if (!props.usuario) {
    return;
  }
  emit('guardar', {
    id_usuario: props.usuario.id_usuario,
    nombre_usuario: form.nombreUsuario,
    email: form.email,
    id_rol: form.idRol,
    motivo_cambio_rol: rolCambio.value ? form.motivoCambioRol.trim() : undefined,
  });
}

function cerrar() {
  cerrarModal('modalEditarUsuario');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalEditarUsuario"
    icono="bi-pencil-square"
    titulo="Editar Usuario"
    texto-guardar="Guardar Cambios"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="rolCambio && !form.motivoCambioRol.trim()"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Usuario <span class="text-danger">*</span></label>
      <input v-model="form.nombreUsuario" type="text" class="form-control" placeholder="ej: jmartinez" />
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Correo electrónico <span class="text-danger">*</span></label>
      <input v-model="form.email" type="email" class="form-control" placeholder="usuario@correo.com" />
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

    <div v-if="rolCambio" class="mb-0">
      <label class="etiqueta-campo form-label">Motivo del cambio de rol <span class="text-danger">*</span></label>
      <textarea
        v-model="form.motivoCambioRol"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. el empleado fue promovido a coordinador"
        autocomplete="off"
      ></textarea>
      <div class="form-text">Queda registro de este motivo y de quién cambió el rol.</div>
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
