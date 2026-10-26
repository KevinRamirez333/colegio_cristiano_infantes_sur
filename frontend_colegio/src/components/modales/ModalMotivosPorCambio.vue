<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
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
const usarMismoMotivo = ref(false);
const motivoParaTodos = ref('');

// Cada vez que cambia la lista de cambios se parte de motivos vacíos y un motivo por cambio.
watch(
  () => props.cambios,
  (cambios) => {
    for (const clave of Object.keys(motivosPorClave)) {
      delete motivosPorClave[clave];
    }
    for (const cambio of cambios) {
      motivosPorClave[String(cambio.clave)] = '';
    }
    usarMismoMotivo.value = false;
    motivoParaTodos.value = '';
  },
  { immediate: true },
);

// Con el interruptor activado basta el motivo común; si no, cada cambio necesita el suyo.
const motivosCompletos = computed(() => {
  if (props.cambios.length === 0) return false;
  if (usarMismoMotivo.value) return motivoParaTodos.value.trim() !== '';
  return props.cambios.every((cambio) => motivosPorClave[String(cambio.clave)]?.trim());
});

function confirmar() {
  if (!motivosCompletos.value) return;
  const motivosLimpios: Record<string, string> = {};
  for (const cambio of props.cambios) {
    const motivo = usarMismoMotivo.value ? motivoParaTodos.value : (motivosPorClave[String(cambio.clave)] ?? '');
    motivosLimpios[String(cambio.clave)] = motivo.trim();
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
    :deshabilitar-guardar="!motivosCompletos"
    @guardar="confirmar"
  >
    <p class="mb-1">
      Se {{ cambios.length === 1 ? 'ha modificado 1 nota' : `han modificado ${cambios.length} notas` }}. Ingresa la
      justificación de cada cambio:
    </p>
    <p v-if="contexto" class="text-secondary small">{{ contexto }}</p>

    <div v-if="cambios.length > 1" class="form-check form-switch mb-3">
      <input :id="`${id}-mismo-motivo`" v-model="usarMismoMotivo" class="form-check-input" type="checkbox" role="switch" />
      <label class="form-check-label" :for="`${id}-mismo-motivo`">
        ¿Desea aplicar el mismo motivo de modificación a todas las notas?
      </label>
    </div>

    <div v-for="cambio in cambios" :key="cambio.clave" class="border rounded p-2 mb-2">
      <div class="fw-semibold text-dark text-capitalize">
        {{ cambio.titulo }}<span v-if="cambio.detalle" class="text-secondary fw-normal"> ({{ cambio.detalle }})</span>
      </div>
      <div class="small" :class="{ 'mb-1': !usarMismoMotivo }">
        Nota anterior: <strong>{{ cambio.valorAnterior }}</strong> ➜ Nueva nota: <strong>{{ cambio.valorNuevo }}</strong>
      </div>
      <input
        v-if="!usarMismoMotivo"
        v-model="motivosPorClave[String(cambio.clave)]"
        type="text"
        class="form-control form-control-sm"
        maxlength="500"
        placeholder="Ej. Error en sumatoria del examen final"
        autocomplete="off"
      />
    </div>

    <div v-if="usarMismoMotivo">
      <label class="form-label small fw-semibold" :for="`${id}-motivo-comun`">
        Motivo para todas las notas <span class="text-danger">*</span>
      </label>
      <input
        :id="`${id}-motivo-comun`"
        v-model="motivoParaTodos"
        type="text"
        class="form-control form-control-sm"
        maxlength="500"
        placeholder="Ej. Revisión de exámenes autorizada por coordinación"
        autocomplete="off"
      />
    </div>
  </ModalBase>
</template>

<style scoped>
.form-control:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
