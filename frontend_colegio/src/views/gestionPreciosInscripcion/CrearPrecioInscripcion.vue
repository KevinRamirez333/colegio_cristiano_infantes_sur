<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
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
  motivo: '',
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
  form.motivo = '';
}

// Mismo orden que el resto del sistema: de mayor a menor nivel académico y, dentro de
// Básico/Primaria, de grado más alto a más bajo (ver utils/ordenGrados.ts). GradoConNivel
// expone `nombre`, no `grado`: se remapea para poder usar ordenarGrados()/etiquetaGrado().
const gradosOrdenados = computed(() => ordenarGrados(props.grados.map((g) => ({ ...g, grado: g.nombre }))));

const gradosDelNivelElegido = () =>
  form.idNivel === null ? [] : props.grados.filter((g) => g.id_nivel === form.idNivel);

function yaTienePrecio(idGrado: number): boolean {
  return props.precios.find((p) => p.id_grado === idGrado)?.monto !== null;
}

// Nada de esto es "editar" desde la tabla, pero elegir aquí un grado (o un nivel con
// algún grado) que YA tenía precio configurado igual sobrescribe un valor existente:
// se le pide motivo y el backend deja constancia en el historial, igual que Editar.
function seSobrescribiraAlgunPrecio(): boolean {
  if (form.aplicarANivel) return gradosDelNivelElegido().some((g) => yaTienePrecio(g.id_grado));
  return form.idGrado !== null && yaTienePrecio(form.idGrado);
}

function puedeGuardar(): boolean {
  if (form.monto === null || Number(form.monto) < 0) return false;
  if (seSobrescribiraAlgunPrecio() && !form.motivo.trim()) return false;
  if (form.aplicarANivel) return form.idNivel !== null && gradosDelNivelElegido().length > 0;
  return form.idGrado !== null;
}

function guardar() {
  if (!puedeGuardar()) return;

  const monto = Number(form.monto);
  const lineas = form.aplicarANivel
    ? gradosDelNivelElegido().map((g) => ({ id_grado: g.id_grado, monto }))
    : [{ id_grado: form.idGrado as number, monto }];

  emit('guardar', { lineas, motivo: form.motivo.trim() || undefined });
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
          {{ etiquetaGrado(grado) }}{{ yaTienePrecio(grado.id_grado) ? ' — ya tiene precio' : '' }}
        </option>
      </select>
    </div>

    <div v-else class="mb-3">
      <label class="etiqueta-campo form-label">Nivel Educativo <span class="text-danger">*</span></label>
      <select v-model.number="form.idNivel" class="form-select">
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="nivel in niveles" :key="nivel.id_nivel" :value="nivel.id_nivel">
          {{ capitalizarTexto(nivel.nombre) }}
        </option>
      </select>
      <div class="form-text">
        Se guardará este mismo monto para los {{ gradosDelNivelElegido().length }} grado(s) de ese nivel,
        sobrescribiendo el precio que tuvieran configurado.
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Monto (Q) <span class="text-danger">*</span></label>
      <input v-model.number="form.monto" type="number" min="0" step="0.01" class="form-control" />
    </div>

    <div v-if="seSobrescribiraAlgunPrecio()" class="mb-3">
      <label class="etiqueta-campo form-label">Motivo del cambio <span class="text-danger">*</span></label>
      <!-- Campos señuelo para engañar al autocompletado del navegador -->
      <input
        type="text"
        name="falsausernameremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <input
        type="password"
        name="falsapasswordremembered"
        style="width: 0; height: 0; position: absolute; opacity: 0; overflow: hidden; z-index: -1"
        tabindex="-1"
      />
      <textarea
        v-model="form.motivo"
        class="form-control"
        rows="2"
        maxlength="500"
        placeholder="Ej. ajuste anual de precios"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        data-form-type="other"
        data-lpignore="true"
        data-1p-ignore
      ></textarea>
      <div class="form-text">
        {{
          form.aplicarANivel
            ? 'Al menos un grado de ese nivel ya tiene un precio configurado; se sobrescribirá y queda registro en su historial.'
            : 'Ese grado ya tiene un precio configurado; se sobrescribirá y queda registro en su historial.'
        }}
      </div>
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
