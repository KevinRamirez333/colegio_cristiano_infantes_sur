<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import EvitarAutoCompletado from '@/components/camposInformacion/EvitarAutoCompletado.vue';
import { cerrarModal } from '@/utils/modal';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { etiquetaGrado, ordenarGrados } from '@/utils/ordenGrados';
import type { DatosNuevoPrecioInscripcion, GradoConNivel, NivelOpcion, PrecioInscripcionPorGrado } from './tipos';

const props = withDefaults(
  defineProps<{
    grados: GradoConNivel[];
    niveles: NivelOpcion[];
    precios: PrecioInscripcionPorGrado[];
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevoPrecioInscripcion];
}>();

const form = reactive({
  aplicarANivel: false,
  idGrado: null as number | null,
  idNivel: null as number | null,
  monto: null as number | null,
});

// Al alternar el modo, se limpia la selección anterior (grado/nivel) para no guardar
// por accidente una combinación que ya no se ve en el formulario.
function alternarModo() {
  form.idGrado = null;
  form.idNivel = null;
}

function limpiarFormulario() {
  form.aplicarANivel = false;
  form.idGrado = null;
  form.idNivel = null;
  form.monto = null;
}

function yaTienePrecio(idGrado: number): boolean {
  const monto = props.precios.find((p) => p.id_grado === idGrado)?.monto;
  return monto !== null && monto !== undefined;
}

// Este modal solo CREA precios: un grado que ya tiene precio no se ofrece, se cambia con la
// opción de editar de su fila (que además pide motivo y deja historial).
const gradosSinPrecio = computed(() => props.grados.filter((g) => !yaTienePrecio(g.id_grado)));

// Mismo orden que el resto del sistema: de mayor a menor nivel académico y, dentro de
// Básico/Primaria, de grado más alto a más bajo (ver utils/ordenGrados.ts). GradoConNivel
// expone `nombre`, no `grado`: se remapea para poder usar ordenarGrados()/etiquetaGrado().
const gradosOrdenados = computed(() => ordenarGrados(gradosSinPrecio.value.map((g) => ({ ...g, grado: g.nombre }))));

// Solo los niveles que todavía tienen algún grado sin precio.
const nivelesConGradosSinPrecio = computed(() =>
  props.niveles.filter((nivel) => gradosSinPrecio.value.some((g) => g.id_nivel === nivel.id_nivel)),
);

const gradosDelNivelElegido = () =>
  form.idNivel === null ? [] : gradosSinPrecio.value.filter((g) => g.id_nivel === form.idNivel);

function puedeGuardar(): boolean {
  if (form.monto === null || Number(form.monto) < 0) return false;
  if (form.aplicarANivel) return form.idNivel !== null && gradosDelNivelElegido().length > 0;
  return form.idGrado !== null;
}

function guardar() {
  if (!puedeGuardar()) return;

  const idGrados = form.aplicarANivel
    ? gradosDelNivelElegido().map((g) => g.id_grado)
    : [form.idGrado as number];

  emit('guardar', { idGrados, monto: Number(form.monto) });
}

function cerrar() {
  cerrarModal('modalCrearPrecioInscripcion');
}

let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearPrecioInscripcion');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearPrecioInscripcion"
    icono="bi-cash-coin"
    titulo="Nuevo Precio de Inscripción"
    texto-guardar="Guardar Precio"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar()"
    @guardar="guardar"
  >
    <EvitarAutoCompletado />

    <div class="mb-3">
      <div class="form-check form-switch">
        <input
          id="switchAplicarNivel"
          v-model="form.aplicarANivel"
          class="form-check-input"
          type="checkbox"
          role="switch"
          @change="alternarModo"
        />
        <label class="form-check-label small" for="switchAplicarNivel">
          ¿Desea aplicar este monto de inscripción a todo un nivel educativo?
        </label>
      </div>
    </div>

    <div v-if="!form.aplicarANivel" class="mb-3">
      <label class="etiqueta-campo form-label">Grado <span class="text-danger">*</span></label>
      <select v-model.number="form.idGrado" class="form-select">
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="grado in gradosOrdenados" :key="grado.id_grado" :value="grado.id_grado">
          {{ etiquetaGrado(grado) }}
        </option>
      </select>
      <div class="form-text">Solo aparecen los grados que todavía no tienen precio. Para cambiar uno existente usa Editar.</div>
    </div>

    <div v-else class="mb-3">
      <label class="etiqueta-campo form-label">Nivel Educativo <span class="text-danger">*</span></label>
      <select v-model.number="form.idNivel" class="form-select">
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="nivel in nivelesConGradosSinPrecio" :key="nivel.id_nivel" :value="nivel.id_nivel">
          {{ capitalizarTexto(nivel.nombre) }}
        </option>
      </select>
      <div class="form-text">
        Se guardará este mismo monto para los {{ gradosDelNivelElegido().length }} grado(s) de ese nivel que todavía
        no tienen precio. Los que ya tienen uno no se modifican; para cambiarlos usa Editar.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto (Q) <span class="text-danger">*</span></label>
      <input v-model.number="form.monto" type="number" min="0" step="0.01" class="form-control" />
    </div>
  </ModalBase>
</template>

<style scoped>
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
