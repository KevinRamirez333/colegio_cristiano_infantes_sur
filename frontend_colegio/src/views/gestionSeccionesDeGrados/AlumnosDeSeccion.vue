<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import { cerrarModal } from '@/utils/modal';
import { formatearFecha } from '@/utils/formatearFecha';
import { capitalizarTexto } from '@/utils/capitalizarTexto';
import type { AlumnoDeSeccion, AsignacionSeccion } from './tipos';

const props = withDefaults(
  defineProps<{
    asignacion: AsignacionSeccion | null;
    alumnos?: AlumnoDeSeccion[];
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    alumnos: () => [],
    cargando: false,
    error: null,
  },
);

// Los inscritos activos son los que cuentan para el cupo; los inactivos (por ejemplo, un alumno
// que se retiró) se muestran aparte y solo si existe alguno.
const alumnosActivos = computed(() => props.alumnos.filter((a) => a.estado === 'activo'));
const alumnosInactivos = computed(() => props.alumnos.filter((a) => a.estado === 'inactivo'));

function cerrar() {
  cerrarModal('modalAlumnosDeSeccion');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalAlumnosDeSeccion"
    icono="bi-people"
    titulo="Alumnos de la Sección"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="row g-3 mb-3">
      <div class="col-6 col-md-4">
        <label class="etiqueta-campo form-label">Grado</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">
          {{ asignacion ? capitalizarTexto(asignacion.grado) : '' }}
        </p>
      </div>
      <div class="col-6 col-md-4">
        <label class="etiqueta-campo form-label">Sección</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ asignacion?.seccion }}</p>
      </div>
      <div class="col-12 col-md-4">
        <label class="etiqueta-campo form-label">Cupo</label>
        <p class="form-control-plaintext fw-semibold text-dark mb-0">
          {{ alumnosActivos.length }} de {{ asignacion?.capacidad }} alumnos
        </p>
      </div>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando alumnos…</div>
    <template v-else>
      <div class="table-responsive">
        <table class="table table-sm table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Código Personal</th>
              <th>Nombre completo</th>
              <th>Fecha de inscripción</th>
            </tr>
          </thead>
          <tbody v-if="alumnosActivos.length === 0">
            <tr>
              <td colspan="3" class="text-center text-secondary py-3">
                Esta sección no tiene alumnos inscritos.
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr v-for="alumno in alumnosActivos" :key="alumno.id_inscripcion">
              <td class="fw-semibold text-dark">{{ alumno.id_alumno }}</td>
              <td>{{ alumno.alumno }}</td>
              <td>{{ alumno.fecha_inscripcion ? formatearFecha(alumno.fecha_inscripcion) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="alumnosInactivos.length > 0" class="mt-4">
        <h3 class="titulo-seccion mb-2">Alumnos inactivos</h3>
        <div class="table-responsive">
          <table class="table table-sm table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Código Personal</th>
                <th>Nombre completo</th>
                <th>Fecha de inscripción</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="alumno in alumnosInactivos" :key="alumno.id_inscripcion" class="text-secondary">
                <td class="fw-semibold">{{ alumno.id_alumno }}</td>
                <td>{{ alumno.alumno }}</td>
                <td>{{ alumno.fecha_inscripcion ? formatearFecha(alumno.fecha_inscripcion) : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </ModalBase>
</template>

<style scoped>
/* Header/footer y sus estilos los resuelve ModalBase.vue. */
.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.titulo-seccion {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
</style>
