<script setup lang="ts">
import { computed } from 'vue';
import ModalBase from '@/components/modales/ModalBase.vue';
import type { FilaBoleta } from './tipos';
import { TOTAL_BIMESTRES } from './constantes';
import { cerrarModal } from '@/utils/modal';

const props = withDefaults(
  defineProps<{
    nombreAlumno?: string | null;
    filas: FilaBoleta[];
    cargando?: boolean;
    error?: string | null;
  }>(),
  {
    nombreAlumno: null,
    cargando: false,
    error: null,
  },
);

const bimestres = computed(() => Array.from({ length: TOTAL_BIMESTRES }, (_, i) => i + 1));

// Pivotea las filas planas (materia, bimestre, nota) en una fila por materia con
// una columna por bimestre, para que la tabla se pueda armar con un solo v-for.
// El promedio se calcula solo con los bimestres que ya tienen nota registrada
// (si aún llevan dos de cuatro, promedia esos dos, no cuenta los vacíos como 0).
const filasPorMateria = computed(() => {
  const materias = new Map<number, { id_materia: number; materia: string; notas: Record<number, number | null> }>();
  for (const fila of props.filas) {
    if (!materias.has(fila.id_materia)) {
      materias.set(fila.id_materia, { id_materia: fila.id_materia, materia: fila.materia, notas: {} });
    }
    materias.get(fila.id_materia)!.notas[fila.bimestre] = fila.nota;
  }
  return Array.from(materias.values()).map((materia) => {
    const notasRegistradas = Object.values(materia.notas).filter((nota): nota is number => nota !== null);
    const promedio =
      notasRegistradas.length > 0
        ? Math.round((notasRegistradas.reduce((suma, nota) => suma + nota, 0) / notasRegistradas.length) * 100) / 100
        : null;
    return { ...materia, promedio };
  });
});

function cerrar() {
  cerrarModal('modalBoletaAlumno');
}

defineExpose({ cerrar });
</script>

<template>
  <ModalBase
    id="modalBoletaAlumno"
    icono="bi-journal-text"
    titulo="Boleta del Alumno"
    tamano="grande"
    :error="error"
    ocultar-accion-guardar
  >
    <div class="mb-3">
      <label class="etiqueta-campo form-label">Alumno</label>
      <p class="form-control-plaintext fw-semibold text-dark mb-0">{{ nombreAlumno }}</p>
    </div>

    <div v-if="cargando" class="text-center text-secondary py-4">Cargando boleta…</div>
    <div v-else class="table-responsive">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead>
          <tr>
            <th>Materia</th>
            <th v-for="bimestre in bimestres" :key="bimestre" class="text-center">Bimestre {{ bimestre }}</th>
            <th class="text-center">Promedio</th>
          </tr>
        </thead>
        <tbody v-if="filasPorMateria.length === 0">
          <tr>
            <td :colspan="bimestres.length + 2" class="text-center text-secondary py-3">
              Este alumno no tiene materias asignadas.
            </td>
          </tr>
        </tbody>
        <tbody v-else>
          <tr v-for="materia in filasPorMateria" :key="materia.id_materia">
            <td class="fw-semibold text-dark text-capitalize">{{ materia.materia }}</td>
            <td v-for="bimestre in bimestres" :key="bimestre" class="text-center">
              {{ materia.notas[bimestre] ?? '—' }}
            </td>
            <td
              class="text-center fw-semibold text-dark"
              :title="materia.promedio !== null ? `Promedio exacto: ${materia.promedio}` : undefined"
            >
              {{ materia.promedio !== null ? Math.round(materia.promedio) : '—' }}
            </td>
          </tr>
        </tbody>
      </table>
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
</style>
