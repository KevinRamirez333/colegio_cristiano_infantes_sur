<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import api from '@/services/api';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { TipoDocumento } from '@/views/gestionTiposDocumento/tipos';
import type {
  AlumnoDisponible,
  CicloEscolarActivo,
  DatosNuevaEntrega,
  EncargadoDeAlumno,
} from './tipos';
import { cerrarModal } from '@/utils/modal';
import { crearBuscadorListado } from '@/utils/buscadorListado';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import { fechaLocalHoy } from '@/utils/fechaLocal';

const props = withDefaults(
  defineProps<{
    catalogoAlumnos: AlumnoDisponible[];
    catalogoTiposDocumento: TipoDocumento[];
    cicloActivo: CicloEscolarActivo | null;
    idEmpleadoSesion: number | null;
    nombreEmpleadoSesion: string;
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

// La fecha de entrega siempre es la de hoy (igual que en CrearPagoInscripcion.vue y
// el resto de módulos de pago): no se deja elegir, para que nadie registre una
// entrega con una fecha distinta a cuando realmente ocurrió.
const form = reactive({
  fecha_entrega: fechaLocalHoy(),
});

function textoOpcionAlumno(alumno: AlumnoDisponible) {
  return `${alumno.id_alumno} — ${alumno.nombre} ${alumno.apellido}`;
}

function textoOpcionTipoDocumento(tipoDocumento: TipoDocumento) {
  return capitalizarTexto(tipoDocumento.nombre);
}

const alumnosActivos = computed(() => props.catalogoAlumnos.filter((alumno) => alumno.estado === 'activo'));
// Solo se ofrecen tipos de documento activos: si el que se busca no aparece, hay que darlo
// de alta primero en el catálogo de Tipos de Documento (este modal no crea tipos de documento).
const tiposDocumentoActivos = computed(() => props.catalogoTiposDocumento.filter((tipoDocumento) => tipoDocumento.estado === 'activo'));

const {
  textoBuscado: textoAlumnoBuscado,
  idElegido: idAlumnoElegido,
  opcionesFiltradas: alumnosFiltrados,
  limpiar: limpiarBusquedaAlumno,
} = crearBuscadorListado(alumnosActivos, (a) => a.id_alumno, textoOpcionAlumno);

const {
  textoBuscado: textoTipoDocumentoBuscado,
  idElegido: idTipoDocumentoElegido,
  opcionesFiltradas: tiposDocumentoFiltrados,
  limpiar: limpiarBusquedaTipoDocumento,
} = crearBuscadorListado(tiposDocumentoActivos, (d) => d.id_tipo_documento, textoOpcionTipoDocumento);

// El encargado NO se busca de forma independiente: se resuelve a partir del alumno
// elegido (igual que en CrearPagoInscripcion.vue). Si hay exactamente uno, se
// autoselecciona; si hay varios (ej. papá y mamá), el usuario elige cuál recibe el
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
  form.fecha_entrega = fechaLocalHoy();
  limpiarBusquedaAlumno();
  limpiarBusquedaTipoDocumento();
  encargadosDelAlumno.value = [];
  idEncargadoElegido.value = null;
}

const puedeGuardar = computed(
  () =>
    !!idAlumnoElegido.value &&
    !!idTipoDocumentoElegido.value &&
    !!idEncargadoElegido.value &&
    !!props.cicloActivo &&
    !!props.idEmpleadoSesion,
);

function guardar() {
  if (!puedeGuardar.value) {
    return;
  }
  emit('guardar', {
    id_alumno: idAlumnoElegido.value as string,
    id_tipo_documento: idTipoDocumentoElegido.value as number,
    id_ciclo: (props.cicloActivo as CicloEscolarActivo).id_ciclo,
    id_empleado: props.idEmpleadoSesion as number,
    id_encargado: idEncargadoElegido.value as number,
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
    icono="bi-send-check"
    titulo="Registrar Nueva Entrega"
    texto-guardar="Guardar Entrega"
    :error="error"
    :guardando="guardando"
    :deshabilitar-guardar="!puedeGuardar"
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

    <div v-if="idAlumnoElegido" class="mb-3">
      <label class="etiqueta-campo form-label">Encargado (quien recibe) <span class="text-danger">*</span></label>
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
      <input
        v-model="textoTipoDocumentoBuscado"
        list="listaTiposDocumentoEntrega"
        type="text"
        class="form-control"
        placeholder="Escribe para buscar un documento…"
        autocomplete="off"
      />
      <datalist id="listaTiposDocumentoEntrega">
        <option
          v-for="tipoDocumento in tiposDocumentoFiltrados"
          :key="tipoDocumento.id_tipo_documento"
          :value="textoOpcionTipoDocumento(tipoDocumento)"
        />
      </datalist>
      <div class="form-text">¿No encuentras el documento? Créalo primero en el catálogo de Tipos de Documento.</div>
    </div>

    <div class="row">
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Ciclo Escolar</label>
        <input
          :value="cicloActivo ? cicloActivo.anio : 'No hay ningún ciclo escolar activo'"
          type="text"
          class="form-control"
          disabled
        />
      </div>
      <div class="col-12 col-md-6 mb-3">
        <label class="etiqueta-campo form-label">Entregado por</label>
        <input :value="nombreEmpleadoSesion || 'No se pudo identificar al empleado'" type="text" class="form-control" disabled />
      </div>
    </div>

    <div class="mb-3">
      <label class="etiqueta-campo form-label">Fecha de Entrega</label>
      <input v-model="form.fecha_entrega" type="date" class="form-control" />
      <div class="form-text">Sugerida la fecha de hoy; puedes cambiarla si es necesario.</div>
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
