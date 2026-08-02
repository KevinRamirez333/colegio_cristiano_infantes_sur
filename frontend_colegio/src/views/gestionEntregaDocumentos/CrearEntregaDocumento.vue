<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Documento } from '@/views/gestionDocumentos/tipos';
import type { AlumnoDisponible, CicloEscolarActivo, DatosNuevaEntrega } from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';

const props = withDefaults(
  defineProps<{
    catalogoAlumnos: AlumnoDisponible[];
    catalogoDocumentos: Documento[];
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
  guardar: [datos: DatosNuevaEntrega];
}>();

const form = reactive({
  fecha_entrega: '',
});

function textoOpcionAlumno(alumno: AlumnoDisponible) {
  return `${alumno.id_alumno} — ${alumno.nombre} ${alumno.apellido}`;
}

function textoOpcionDocumento(documento: Documento) {
  return documento.nombre;
}

const alumnosActivos = computed(() => props.catalogoAlumnos.filter((alumno) => alumno.estado === 'activo'));
// Solo se ofrecen documentos activos: si el que se busca no aparece, hay que darlo
// de alta primero en el catálogo de Documentos (este modal no crea documentos).
const documentosActivos = computed(() => props.catalogoDocumentos.filter((documento) => documento.estado === 'activo'));

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas: alumnosFiltrados,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(alumnosActivos, (a) => a.id_alumno, textoOpcionAlumno);

const {
  textoBuscado: textoDocumentoBuscado,
  idElegido: idDocumentoElegido,
  opcionesFiltradas: documentosFiltrados,
  limpiar: limpiarBusquedaDocumento,
} = crearBuscadorListado(documentosActivos, (d) => d.id_documento, textoOpcionDocumento);

function limpiarFormulario() {
  form.fecha_entrega = '';
  limpiarBusquedaAlumno();
  limpiarBusquedaDocumento();
}

function guardar() {
  if (!idAlumnoElegido.value || !idDocumentoElegido.value || !props.cicloActivo) {
    return;
  }
  emit('guardar', {
    id_alumno: idAlumnoElegido.value,
    id_documento: idDocumentoElegido.value,
    id_ciclo: props.cicloActivo.id_ciclo,
    fecha_entrega: form.fecha_entrega,
  });
}

function cerrar() {
  cerrarModal('modalCrearEntregaDocumento');
}

// Limpia los campos cada vez que se abre el modal, para que no arrastre
// los datos de la entrega creada en la apertura anterior.
let elementoModal: HTMLElement | null = null;
onMounted(() => {
  elementoModal = document.getElementById('modalCrearEntregaDocumento');
  elementoModal?.addEventListener('show.bs.modal', limpiarFormulario);
});
onUnmounted(() => {
  elementoModal?.removeEventListener('show.bs.modal', limpiarFormulario);
});

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalCrearEntregaDocumento"
    icono="bi-clipboard-check"
    titulo="Registrar Nueva Entrega"
    texto-guardar="Guardar Entrega"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!idAlumnoElegido || !idDocumentoElegido || !cicloActivo"
    @guardar="guardar"
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno <span class="text-danger">*</span></label>
      <input
        v-model="textoAlumnoBuscado"
        list="listaAlumnosEntrega"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un alumno…"
        autocomplete="off"
      />
      <datalist id="listaAlumnosEntrega">
        <option v-for="alumno in alumnosFiltrados" :key="alumno.id_alumno" :value="textoOpcionAlumno(alumno)" />
      </datalist>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Documento <span class="text-danger">*</span></label>
      <input
        v-model="textoDocumentoBuscado"
        list="listaDocumentosEntrega"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un documento…"
        autocomplete="off"
      />
      <datalist id="listaDocumentosEntrega">
        <option v-for="documento in documentosFiltrados" :key="documento.id_documento" :value="textoOpcionDocumento(documento)" />
      </datalist>
      <div class="form-text">¿No encuentras el documento? Créalo primero en el catálogo de Documentos.</div>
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

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha de Entrega</label>
      <input v-model="form.fecha_entrega" type="date" class="form-control" />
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
