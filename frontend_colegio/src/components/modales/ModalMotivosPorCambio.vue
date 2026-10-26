<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { CambioPorJustificar } from '@/components/modales/tiposModales';
import { cerrarModal } from '@/utils/modal';

// Modal reutilizable para pedir un motivo distinto por cada cambio antes de guardar (ej.
// notas modificadas). Solo captura los motivos: quien lo usa recibe el evento `confirmar`
// con un motivo por cada `clave` y hace la llamada al backend.
const props = withDefaults(
  defineProps<{
    // Id del elemento .modal (ej. 'modalMotivosCambioNotas'): lo usa abrirModal().
    id: string;
    titulo: string;
    // Línea de contexto bajo el título, ej. "Juan Pérez - Bimestre 2".
    contexto?: string;
    cambios: CambioPorJustificar[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  { contexto: '', guardando: false, error: null },
);

const emit = defineEmits<{
  confirmar: [motivosPorClave: Record<string, string>];
}>();

const motivosPorClave = reactive<Record<string, string>>({});
const motivoParaTodos = reactive({ texto: '' });

// Cada vez que cambia la lista de cambios se parte de motivos vacíos.
watch(
  () => props.cambios,
  (cambios) => {
    for (const clave of Object.keys(motivosPorClave)) {
      delete motivosPorClave[clave];
    }
    for (const cambio of cambios) {
      motivosPorClave[String(cambio.clave)] = '';
    }
    motivoParaTodos.texto = '';
  },
  { immediate: true },
);

const todosTienenMotivo = computed(
  () => props.cambios.length > 0 && props.cambios.every((cambio) => motivosPorClave[String(cambio.clave)]?.trim()),
);

function aplicarMismoMotivoATodos() {
  const texto = motivoParaTodos.texto.trim();
  if (!texto) return;
  for (const cambio of props.cambios) {
    motivosPorClave[String(cambio.clave)] = texto;
  }
}

function confirmar() {
  if (!todosTienenMotivo.value) return;
  const motivosLimpios: Record<string, string> = {};
  for (const cambio of props.cambios) {
    motivosLimpios[String(cambio.clave)] = (motivosPorClave[String(cambio.clave)] ?? '').trim();
  }
  emit('confirmar', motivosLimpios);
}

function cerrar() {
  cerrarModal(props.id);
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    :id="id"
    icono="bi-pencil-square"
    :titulo="titulo"
    tamano="grande"
    texto-guardar="Confirmar y Guardar"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!todosTienenMotivo"
    @guardar="confirmar"
  >
    <p class="mb-1">
      Se {{ cambios.length === 1 ? 'ha modificado 1 nota' : `han modificado ${cambios.length} notas` }}. Ingresa la
      justificación de cada cambio:
    </p>
    <p v-if="contexto" class="text-secondary small">{{ contexto }}</p>

    <div v-for="cambio in cambios" :key="cambio.clave" class="border rounded p-2 mb-2">
      <div class="fw-semibold text-dark text-capitalize">
        {{ cambio.titulo }}<span v-if="cambio.detalle" class="text-secondary fw-normal"> ({{ cambio.detalle }})</span>
      </div>
      <div class="small mb-1">
        Nota anterior: <strong>{{ cambio.valorAnterior }}</strong> ➜ Nueva nota: <strong>{{ cambio.valorNuevo }}</strong>
      </div>
      <input
        v-model="motivosPorClave[String(cambio.clave)]"
        type="text"
        class="form-control form-control-sm"
        maxlength="500"
        placeholder="Motivo del cambio"
        autocomplete="off"
      />
    </div>

    <hr />
    <div class="input-group input-group-sm">
      <input
        v-model="motivoParaTodos.texto"
        type="text"
        class="form-control"
        maxlength="500"
        placeholder="Motivo común para todos los cambios"
        autocomplete="off"
      />
      <button type="button" class="btn btn-outline-secondary" @click="aplicarMismoMotivoATodos">
        Aplicar mismo motivo a todos
      </button>
    </div>
  </ModalBase>
</template>

<style scoped>
.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
