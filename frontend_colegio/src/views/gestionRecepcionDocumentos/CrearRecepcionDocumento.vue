<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { TipoDocumento } from '@/views/gestionTiposDocumento/tipos';
import type { AlumnoDisponible, CicloEscolarActivo, DatosNuevaRecepcion } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { fechaLocalHoy } from '@/utils/fechaLocal';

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

function limpiarFormulario() {
  form.estado = 'recibido';
  form.fecha_recepcion = fechaLocalHoy();
  limpiarBusquedaAlumno();
  limpiarBusquedaTipoDocumento();
}

function guardar() {
  if (!idAlumnoElegido.value || !idTipoDocumentoElegido.value || !props.cicloActivo) {
    return;
  }
  emit('guardar', {
    id_alumno: idAlumnoElegido.value,
    id_tipo_documento: idTipoDocumentoElegido.value,
    id_ciclo: props.cicloActivo.id_ciclo,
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
    :deshabilitar-guardar="!idAlumnoElegido || !idTipoDocumentoElegido || !cicloActivo || !form.fecha_recepcion"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
      <input
        v-model="textoAlumnoBuscado"
        list="listaAlumnosRecepcion"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un alumno…"
        autocomplete="off"
      />
      <datalist id="listaAlumnosRecepcion">
        <option v-for="alumno in alumnosFiltrados" :key="alumno.id_alumno" :value="textoOpcionAlumno(alumno)" />
      </datalist>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Documento <span class="text-danger">*</span></label>
      <input
        v-model="textoTipoDocumentoBuscado"
        list="listaTiposDocumentoRecepcion"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un documento…"
        autocomplete="off"
      />
      <datalist id="listaTiposDocumentoRecepcion">
        <option
          v-for="tipoDocumento in tiposDocumentoFiltrados"
          :key="tipoDocumento.id_tipo_documento"
          :value="textoOpcionTipoDocumento(tipoDocumento)"
        />
      </datalist>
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
