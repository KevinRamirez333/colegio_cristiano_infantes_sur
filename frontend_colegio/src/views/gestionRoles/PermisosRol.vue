<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import ModalAnularConMotivo from '@/components/modales/ModalAnularConMotivo.vue';
import type { DatosPermisosRol, Permiso, Rol } from './tipos';
import { abrirModal, cerrarModal } from '@/utils/modal';

const ID_MODAL_PERMISOS = 'modalPermisosRol';
const ID_MODAL_MOTIVO = 'modalMotivoPermisosRol';

const props = withDefaults(
  defineProps<{
    rol: Rol | null;
    catalogo: Permiso[];
    asignados: Permiso[];
    cargando?: boolean;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    cargando: false,
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosPermisosRol];
}>();

const seleccionados = ref<Set<number>>(new Set());

// Cada vez que se cargan los permisos ya asignados de un rol (al abrir el modal), se
// reinicia la selección con esos ids. El PUT manda el arreglo completo, así que la
// selección debe partir exactamente de lo que ya tiene el rol en el backend.
watch(
  () => props.asignados,
  (nuevos) => {
    seleccionados.value = new Set(nuevos.map((permiso) => permiso.id_permiso));
  },
);

// Diferencia entre lo que el rol tiene guardado y lo que está marcado ahora. El motivo del
// cambio solo se pide cuando hay diferencias: si solo se está consultando, no se pide nada.
const permisosOriginales = computed(() => new Set(props.asignados.map((permiso) => permiso.id_permiso)));
const cantidadAgregados = computed(
  () => Array.from(seleccionados.value).filter((id) => !permisosOriginales.value.has(id)).length,
);
const cantidadQuitados = computed(
  () => Array.from(permisosOriginales.value).filter((id) => !seleccionados.value.has(id)).length,
);
const hayCambios = computed(() => cantidadAgregados.value > 0 || cantidadQuitados.value > 0);

// El catálogo ya viene filtrado a permisos activos (GET /permisos/selector).
const grupos = computed(() => {
  const mapa = new Map<string, Permiso[]>();
  for (const permiso of props.catalogo) {
    if (!mapa.has(permiso.modulo)) mapa.set(permiso.modulo, []);
    mapa.get(permiso.modulo)!.push(permiso);
  }
  return Array.from(mapa.entries()).map(([modulo, permisos]) => ({ modulo, permisos }));
});

function estaSeleccionado(idPermiso: number) {
  return seleccionados.value.has(idPermiso);
}

function alternar(idPermiso: number) {
  const copia = new Set(seleccionados.value);
  if (copia.has(idPermiso)) {
    copia.delete(idPermiso);
  } else {
    copia.add(idPermiso);
  }
  seleccionados.value = copia;
}

function grupoCompleto(permisos: Permiso[]) {
  return permisos.length > 0 && permisos.every((p) => seleccionados.value.has(p.id_permiso));
}

// Si el módulo ya está completo, el check lo vacía; si falta alguno, lo completa.
function marcarODesmarcarGrupo(permisos: Permiso[]) {
  const completo = grupoCompleto(permisos);
  const copia = new Set(seleccionados.value);
  for (const permiso of permisos) {
    if (completo) {
      copia.delete(permiso.id_permiso);
    } else {
      copia.add(permiso.id_permiso);
    }
  }
  seleccionados.value = copia;
}

const todosLosIds = computed(() => grupos.value.flatMap((g) => g.permisos.map((p) => p.id_permiso)));
const todoSeleccionado = computed(
  () => todosLosIds.value.length > 0 && todosLosIds.value.every((id) => seleccionados.value.has(id)),
);

function marcarODesmarcarTodos() {
  seleccionados.value = todoSeleccionado.value ? new Set() : new Set(todosLosIds.value);
}

// Los dos modales se alternan en vez de apilarse (un modal de Bootstrap sobre otro rompe el
// bloqueo de scroll al cerrar el de arriba): al pulsar "Guardar Permisos" este se oculta, se abre
// el del motivo y, si se cancela, se vuelve a abrir este con la selección intacta (el componente
// sigue montado, así que `seleccionados` no se pierde).
let cerrandoTodo = false;

function pedirMotivo() {
  if (!props.rol || !hayCambios.value) {
    return;
  }
  document
    .getElementById(ID_MODAL_PERMISOS)
    ?.addEventListener('hidden.bs.modal', () => abrirModal(ID_MODAL_MOTIVO), { once: true });
  cerrarModal(ID_MODAL_PERMISOS);
}

function confirmarMotivo(datos: { motivo: string }) {
  if (!props.rol) {
    return;
  }
  emit('guardar', {
    id_rol: props.rol.id_rol,
    idsPermiso: Array.from(seleccionados.value),
    motivo: datos.motivo,
  });
}

// Si el modal del motivo se cierra sin haber guardado (Cancelar o la X), se regresa a los permisos.
function alCerrarseMotivo() {
  if (cerrandoTodo) {
    cerrandoTodo = false;
    return;
  }
  abrirModal(ID_MODAL_PERMISOS);
}

let elementoMotivo: HTMLElement | null = null;
onMounted(() => {
  elementoMotivo = document.getElementById(ID_MODAL_MOTIVO);
  elementoMotivo?.addEventListener('hidden.bs.modal', alCerrarseMotivo);
});
onUnmounted(() => {
  elementoMotivo?.removeEventListener('hidden.bs.modal', alCerrarseMotivo);
});

// Lo llama quien usa el modal cuando el backend aceptó el cambio: cierra el del motivo y no
// vuelve a abrir el de permisos. El de permisos ya está oculto en ese momento: NO se vuelve a
// llamar cerrarModal sobre él, porque cerrarModal lo marca "en cierre" esperando un evento de
// cierre que nunca llega (ya estaba cerrado) y abrirModal se quedaría esperando para siempre.
function cerrar() {
  cerrandoTodo = true;
  cerrarModal(ID_MODAL_MOTIVO);
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalPermisosRol"
    icono="bi-shield-lock"
    titulo="Permisos del Rol"
    tamano="grande"
    desplazable
    texto-guardar="Guardar Permisos"
    :error="error"
    :deshabilitar-guardar="cargando || !hayCambios"
    @guardar="pedirMotivo"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Rol</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ rol?.nombre }}</p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando permisos…</div>
    <div v-else-if="grupos.length === 0" class="text-center text-secondary py-4">
      No hay permisos activos en el catálogo.
    </div>
    <div v-else>
      <div class="form-check mb-3">
        <input
          id="permiso-rol-todos"
          class="form-check-input"
          type="checkbox"
          :checked="todoSeleccionado"
          @change="marcarODesmarcarTodos"
        />
        <label class="form-check-label fw-semibold" for="permiso-rol-todos">Seleccionar todos los permisos</label>
      </div>

      <div id="acordeonPermisosRol" class="accordion accordion-flush">
        <div v-for="(grupo, indice) in grupos" :key="grupo.modulo" class="accordion-item">
          <h3 class="accordion-header">
            <button
              class="accordion-button collapsed titulo-modulo"
              type="button"
              data-bs-toggle="collapse"
              :data-bs-target="`#grupoPermisoRol-${indice}`"
              aria-expanded="false"
              :aria-controls="`grupoPermisoRol-${indice}`"
            >
              {{ grupo.modulo }}
            </button>
          </h3>
          <div
            :id="`grupoPermisoRol-${indice}`"
            class="accordion-collapse collapse"
            data-bs-parent="#acordeonPermisosRol"
          >
            <div class="accordion-body">
              <div class="form-check mb-2 pb-2 border-bottom">
                <input
                  :id="`permiso-rol-grupo-${indice}`"
                  class="form-check-input"
                  type="checkbox"
                  :checked="grupoCompleto(grupo.permisos)"
                  @change="marcarODesmarcarGrupo(grupo.permisos)"
                />
                <label class="form-check-label fw-semibold" :for="`permiso-rol-grupo-${indice}`">
                  Seleccionar todo en {{ grupo.modulo }}
                </label>
              </div>
              <div class="row row-cols-1 row-cols-md-2 g-2">
                <div class="col" v-for="permiso in grupo.permisos" :key="permiso.id_permiso">
                  <div class="form-check">
                    <input
                      :id="`permiso-rol-${permiso.id_permiso}`"
                      class="form-check-input"
                      type="checkbox"
                      :checked="estaSeleccionado(permiso.id_permiso)"
                      @change="alternar(permiso.id_permiso)"
                    />
                    <label class="form-check-label" :for="`permiso-rol-${permiso.id_permiso}`">
                      {{ permiso.accion }}
                      <code class="d-block codigo-permiso">{{ permiso.codigo }}</code>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </ModalBase>

  <ModalAnularConMotivo
    :id="ID_MODAL_MOTIVO"
    icono="bi-shield-lock"
    titulo="Motivo del Cambio de Permisos"
    texto-anular="Guardar Permisos"
    texto-procesando="Guardando…"
    etiqueta-motivo="Motivo del cambio"
    placeholder-motivo="Ej. el rol ahora también atenderá la caja"
    ayuda-motivo="Queda registro de este motivo y de quién modificó los permisos del rol."
    :guardando="guardando"
    :error="error"
    @confirmar="confirmarMotivo"
  >
    <p class="mb-0">
      Cambiaste los permisos del rol <strong>{{ rol?.nombre }}</strong
      >: {{ cantidadAgregados }} {{ cantidadAgregados === 1 ? 'agregado' : 'agregados' }} y
      {{ cantidadQuitados }} {{ cantidadQuitados === 1 ? 'quitado' : 'quitados' }}. Indica el motivo para
      guardarlos.
    </p>
  </ModalAnularConMotivo>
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

.titulo-modulo {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.titulo-modulo:not(.collapsed) {
  color: var(--bs-primary);
  background-color: var(--bs-primary-bg-subtle);
}

.titulo-modulo:focus {
  box-shadow: none;
}

.codigo-permiso {
  color: var(--bs-primary);
  font-size: 0.72rem;
}

.form-check-input {
  border-width: 2px;
  border-color: var(--bs-secondary);
}

.form-check-input:checked {
  background-color: var(--bs-primary);
  border-color: var(--bs-primary);
}
</style>
