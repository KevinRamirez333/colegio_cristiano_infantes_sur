<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { TipoDocumento } from '@/views/gestionTiposDocumento/tipos';
import type { AlumnoDisponible, CicloEscolarActivo, DatosNuevaRecepcion, EncargadoDeAlumno } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { fechaLocalHoy } from '@/utils/fechaLocal';
import CampoAutocompletado from '@/components/camposInformacion/CampoAutocompletado.vue';

const props = withDefaults(
  defineProps<{
    catalogoAlumnos: AlumnoDisponible[];
    catalogoTiposDocumento: TipoDocumento[];
    cicloActivo: CicloEscolarActivo | null;
    guardando?: boolean;
    error?: string | null;
  }>(),
  {
    guardando: false,
    error: null,
  },
);

const emit = defineEmits<{
  guardar: [datos: DatosNuevaRecepcion];
}>();

// Por defecto el documento se registra como recibido y con la fecha de hoy.
const form = reactive({
  estado: 'recibido' as DatosNuevaRecepcion['estado'],
  fecha_recepcion: fechaLocalHoy(),
});

function textoOpcionAlumno(alumno: AlumnoDisponible) {
  return `${alumno.id_alumno} — ${alumno.nombre} ${alumno.apellido}`;
}

function textoOpcionTipoDocumento(tipoDocumento: TipoDocumento) {
  return capitalizarTexto(tipoDocumento.nombre);
}

// Solo se ofrecen tipos de documento activos: si el que se busca no aparece, hay que darlo
// de alta primero en el catálogo de Tipos de Documento (este modal no crea tipos de documento).
const tiposDocumentoActivos = computed(() => props.catalogoTiposDocumento.filter((tipoDocumento) => tipoDocumento.estado === 'activo'));

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas: alumnosFiltrados,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(
  computed(() => props.catalogoAlumnos),
  (a) => a.id_alumno,
  textoOpcionAlumno,
);

const {
  textoBuscado: textoTipoDocumentoBuscado,
  idElegido: idTipoDocumentoElegido,
  opcionesFiltradas: tiposDocumentoFiltrados,
  limpiar: limpiarBusquedaTipoDocumento,
} = crearBuscadorListado(tiposDocumentoActivos, (d) => d.id_tipo_documento, textoOpcionTipoDocumento);

// El encargado NO se busca de forma independiente: se resuelve a partir del alumno
// elegido (igual que en CrearEntregaDocumento.vue). Si hay exactamente uno, se
// autoselecciona; si hay varios (ej. papá y mamá), el usuario elige cuál entrega el
// documento; si no hay ninguno, no se puede continuar.
const encargadosDelAlumno = ref<EncargadoDeAlumno[]>([]);
const cargandoEncargadosDelAlumno = ref(false);
const idEncargadoElegido = ref<number | null>(null);

watch(idAlumnoElegido, async (idAlumno) => {
  encargadosDelAlumno.value = [];
  idEncargadoElegido.value = null;
  if (!idAlumno) return;

  cargandoEncargadosDelAlumno.value = true;
  try {
    const response = await api.get(`/alumnos/${idAlumno}/encargados`);
    const activos: EncargadoDeAlumno[] = response.data.filter((e: EncargadoDeAlumno) => e.estado === 'activo');
    encargadosDelAlumno.value = activos;
    if (activos.length === 1 && activos[0]) {
      idEncargadoElegido.value = activos[0].id_encargado;
    }
  } catch {
    encargadosDelAlumno.value = [];
  } finally {
    cargandoEncargadosDelAlumno.value = false;
  }
});

function limpiarFormulario() {
  form.estado = 'recibido';
  form.fecha_recepcion = fechaLocalHoy();
  limpiarBusquedaAlumno();
  limpiarBusquedaTipoDocumento();
  encargadosDelAlumno.value = [];
  idEncargadoElegido.value = null;
}

function guardar() {
  if (!idAlumnoElegido.value || !idTipoDocumentoElegido.value || !idEncargadoElegido.value || !props.cicloActivo) {
    return;
  }
  emit('guardar', {
    id_alumno: idAlumnoElegido.value,
    id_tipo_documento: idTipoDocumentoElegido.value,
    id_ciclo: props.cicloActivo.id_ciclo,
    id_encargado: idEncargadoElegido.value,
    estado: form.estado,
    fecha_recepcion: form.fecha_recepcion,
  });
}

function cerrar() {
  cerrarModal('modalCrearRecepcionDocumento');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la recepción creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearRecepcionDocumento');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearRecepcionDocumento"
    icono="bi-clipboard-check"
    titulo="Registrar Nueva Recepción"
    texto-guardar="Guardar Recepción"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idAlumnoElegido || !idTipoDocumentoElegido || !idEncargadoElegido || !cicloActivo || !form.fecha_recepcion"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoAlumnoBuscado"
        :opciones="alumnosFiltrados"
        :obtener-texto="textoOpcionAlumno"
        placeholder="Escribe para buscar un alumno…"
        @seleccionar="textoAlumnoBuscado = textoOpcionAlumno($event)"
      />
    </div>

    <div v-if="idAlumnoElegido" class="mb-3">
      <label class="etiqueta-campo form-label">Encargado (quien entrega) <span class="text-danger">*</span></label>
      <div v-if="cargandoEncargadosDelAlumno" class="small text-secondary">Buscando encargado…</div>
      <div v-else-if="encargadosDelAlumno.length === 0" class="small text-danger">
        Este alumno no tiene un encargado activo vinculado.
      </div>
      <select v-else-if="encargadosDelAlumno.length > 1" v-model.number="idEncargadoElegido" class="form-select">
        <option :value="null" disabled>Selecciona…</option>
        <option v-for="enc in encargadosDelAlumno" :key="enc.id_encargado" :value="enc.id_encargado">
          {{ enc.nombre }} {{ enc.apellido }}
        </option>
      </select>
      <p v-else class="form-control-plaintext fw-semibold text-dark mb-0">
        {{ encargadosDelAlumno[0]?.nombre }} {{ encargadosDelAlumno[0]?.apellido }}
      </p>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Documento <span class="text-danger">*</span></label>
      <CampoAutocompletado
        v-model="textoTipoDocumentoBuscado"
        :opciones="tiposDocumentoFiltrados"
        :obtener-texto="textoOpcionTipoDocumento"
        placeholder="Escribe para buscar un documento…"
        @seleccionar="textoTipoDocumentoBuscado = textoOpcionTipoDocumento($event)"
      />
      <div class="form-text">¿No encuentras el documento? Créalo primero en el catálogo de Tipos de Documento.</div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Ciclo Escolar</label>
      <input
        :value="cicloActivo ? cicloActivo.anio : 'No hay ningún ciclo escolar activo'"
        type="text"
        class="form-control"
        disabled
      />
    </div>

    <div class="row">
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Estado <span class="text-danger">*</span></label>
        <select v-model="form.estado" class="form-select">
          <option value="recibido">Recibido</option>
          <option value="incompleto">Incompleto</option>
        </select>
      </div>
      <div class="col-6 mb-3">
        <label class="etiqueta-campo form-label">Fecha de Recepción <span class="text-danger">*</span></label>
        <input v-model="form.fecha_recepcion" type="date" class="form-control" :max="fechaLocalHoy()" />
      </div>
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

.form-control:focus,
.form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}
</style>
