<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import ModalConfirmacion from '@/components/modales/ModalConfirmacion.vue';
import { abrirModal } from '@/utils/modal';
import type { CicloOpcion, DescuentoInscripcion, GradoConNivel, PrecioInscripcionPorGrado } from './tipos';

const MODULO = 'Precios-Inscripcion';

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

// El ciclo se preselecciona con el ciclo activo (solo puede haber uno), pero
// sigue siendo cambiable para configurar precios/descuento de un ciclo futuro
// antes de que esté activo (se cobra la inscripción por adelantado).
const ciclos = ref<CicloOpcion[]>([]);
const idCicloElegido = ref<number | null>(null);
const errorCiclos = ref('');

async function cargarCiclos() {
  errorCiclos.value = '';
  try {
    const response = await api.get('/ciclo-escolar');
    ciclos.value = response.data.filter((c: CicloOpcion) => c.estado !== 'cerrado');
    idCicloElegido.value = ciclos.value.find((c) => c.estado === 'activo')?.id_ciclo ?? ciclos.value[0]?.id_ciclo ?? null;
  } catch {
    errorCiclos.value = 'No se pudieron cargar los ciclos escolares';
  }
}

// Catálogo de grados con su nivel: no cambia según el ciclo elegido, se carga una
// sola vez. Solo se usa para agrupar por nivel en "aplicar a todo el nivel", ya
// que GET /precios-inscripcion no expone id_nivel.
const gradosConNivel = ref<GradoConNivel[]>([]);
async function cargarGrados() {
  try {
    const response = await api.get('/grados');
    gradosConNivel.value = response.data.filter((g: GradoConNivel) => g.estado === 'activo');
  } catch {
    gradosConNivel.value = [];
  }
}

const niveles = computed(() => {
  const vistos = new Map<number, string>();
  for (const grado of gradosConNivel.value) {
    if (!vistos.has(grado.id_nivel)) vistos.set(grado.id_nivel, grado.nivel);
  }
  return Array.from(vistos, ([id_nivel, nombre]) => ({ id_nivel, nombre }));
});

function nivelDeGrado(idGrado: number): number | null {
  return gradosConNivel.value.find((g) => g.id_grado === idGrado)?.id_nivel ?? null;
}

const precios = ref<PrecioInscripcionPorGrado[]>([]);
const cargandoPrecios = ref(false);
const errorPrecios = ref('');

async function cargarPrecios() {
  if (!idCicloElegido.value) {
    precios.value = [];
    return;
  }
  cargandoPrecios.value = true;
  errorPrecios.value = '';
  try {
    const response = await api.get('/precios-inscripcion', { params: { id_ciclo: idCicloElegido.value } });
    precios.value = response.data;
  } catch {
    errorPrecios.value = 'No se pudieron cargar los precios de inscripción';
  } finally {
    cargandoPrecios.value = false;
  }
}

const descuento = ref<DescuentoInscripcion | null>(null);
const cargandoDescuento = ref(false);
const errorDescuento = ref('');

async function cargarDescuento() {
  if (!idCicloElegido.value) {
    descuento.value = null;
    return;
  }
  cargandoDescuento.value = true;
  errorDescuento.value = '';
  try {
    const response = await api.get('/descuento-inscripcion', { params: { id_ciclo: idCicloElegido.value } });
    descuento.value = response.data;
  } catch {
    errorDescuento.value = 'No se pudo cargar el descuento por pronto pago';
  } finally {
    cargandoDescuento.value = false;
  }
}

watch(idCicloElegido, () => {
  cargarPrecios();
  cargarDescuento();
});

onMounted(async () => {
  await cargarCiclos();
  await Promise.all([cargarGrados(), cargarPrecios(), cargarDescuento()]);
});

const guardandoFilaId = ref<number | null>(null);
const errorGuardarFila = ref('');

async function guardarPrecio(fila: PrecioInscripcionPorGrado) {
  if (!idCicloElegido.value) return;
  if (fila.monto === null || fila.monto === undefined || Number(fila.monto) < 0) {
    errorGuardarFila.value = 'El monto debe ser mayor o igual a 0';
    return;
  }
  errorGuardarFila.value = '';
  guardandoFilaId.value = fila.id_grado;
  try {
    await api.put('/precios-inscripcion', {
      id_grado: fila.id_grado,
      id_ciclo: idCicloElegido.value,
      monto: Number(fila.monto),
    });
    refAvisoExito.value?.mostrar(`Precio de ${fila.grado} guardado correctamente`);
  } catch (err: any) {
    errorGuardarFila.value = err.response?.data?.message ?? 'No se pudo guardar el precio';
  } finally {
    guardandoFilaId.value = null;
  }
}

const guardandoDescuento = ref(false);
const errorGuardarDescuento = ref('');

async function guardarDescuento() {
  if (!idCicloElegido.value || !descuento.value) return;
  if (Number(descuento.value.monto_descuento) < 0) {
    errorGuardarDescuento.value = 'El monto del descuento debe ser mayor o igual a 0';
    return;
  }
  errorGuardarDescuento.value = '';
  guardandoDescuento.value = true;
  try {
    await api.put('/descuento-inscripcion', {
      id_ciclo: idCicloElegido.value,
      fecha_limite: descuento.value.fecha_limite || null,
      monto_descuento: Number(descuento.value.monto_descuento),
    });
    refAvisoExito.value?.mostrar('Descuento por pronto pago guardado correctamente');
  } catch (err: any) {
    errorGuardarDescuento.value = err.response?.data?.message ?? 'No se pudo guardar el descuento';
  } finally {
    guardandoDescuento.value = false;
  }
}

// "Aplicar el mismo precio a todo el nivel": no existe endpoint nuevo en el backend
// para esto, se hace un PUT /precios-inscripcion por cada grado de ese nivel.
const nivelParaAplicar = ref<number | null>(null);
const montoParaAplicar = ref<number | null>(null);
const aplicando = ref(false);
const errorAplicarNivel = ref('');
const refConfirmarAplicarNivel = ref<InstanceType<typeof ModalConfirmacion> | null>(null);

const gradosDelNivelElegido = computed(() =>
  nivelParaAplicar.value === null ? [] : precios.value.filter((p) => nivelDeGrado(p.id_grado) === nivelParaAplicar.value),
);

function solicitarAplicarNivel() {
  errorAplicarNivel.value = '';
  if (nivelParaAplicar.value === null) {
    errorAplicarNivel.value = 'Selecciona un nivel educativo';
    return;
  }
  if (montoParaAplicar.value === null || Number(montoParaAplicar.value) < 0) {
    errorAplicarNivel.value = 'Ingresa un monto válido';
    return;
  }
  if (gradosDelNivelElegido.value.length === 0) {
    errorAplicarNivel.value = 'Ese nivel no tiene grados activos';
    return;
  }
  abrirModal('modalConfirmarAplicarNivel');
}

async function confirmarAplicarNivel() {
  if (!idCicloElegido.value || nivelParaAplicar.value === null || montoParaAplicar.value === null) return;

  aplicando.value = true;
  errorAplicarNivel.value = '';
  try {
    await Promise.all(
      gradosDelNivelElegido.value.map((fila) =>
        api.put('/precios-inscripcion', {
          id_grado: fila.id_grado,
          id_ciclo: idCicloElegido.value,
          monto: Number(montoParaAplicar.value),
        }),
      ),
    );
    await cargarPrecios();
    refConfirmarAplicarNivel.value?.cerrar();
    refAvisoExito.value?.mostrar('Precio aplicado a todo el nivel correctamente');
  } catch (err: any) {
    errorAplicarNivel.value = err.response?.data?.message ?? 'No se pudo aplicar el precio a todo el nivel';
  } finally {
    aplicando.value = false;
  }
}
</script>

<template>
  <div class="pagina-precios-inscripcion min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Precios de Inscripción</h1>
        <p class="text-secondary mb-0">
          Configurar el monto de inscripción por grado y el descuento por pronto pago, para cada ciclo escolar.
        </p>
      </div>

      <div v-if="!permisosService.puede(MODULO, 'ver')" class="alert alert-secondary">
        No tienes permiso para ver los precios de inscripción.
      </div>

      <template v-else>
        <AvisoError :mensaje="errorCiclos" variante="pagina" />

        <div class="mb-4" style="max-width: 320px">
          <label class="etiqueta-campo form-label">Ciclo Escolar</label>
          <select v-model.number="idCicloElegido" class="form-select">
            <option :value="null" disabled>Selecciona…</option>
            <option v-for="ciclo in ciclos" :key="ciclo.id_ciclo" :value="ciclo.id_ciclo">
              {{ ciclo.descripcion || ciclo.anio }} ({{ ciclo.estado === 'activo' ? 'Activo' : 'Próximo' }})
            </option>
          </select>
        </div>

        <div class="card shadow-sm mb-4">
          <div class="card-body">
            <h2 class="fs-6 fw-bold text-dark mb-3">Descuento por pronto pago</h2>
            <AvisoError :mensaje="errorDescuento" variante="pagina" />
            <AvisoError :mensaje="errorGuardarDescuento" variante="modal" />
            <div v-if="cargandoDescuento" class="text-secondary small">Cargando…</div>
            <div v-else-if="descuento" class="row align-items-end g-3">
              <div class="col-12 col-md-4">
                <label class="etiqueta-campo form-label">Fecha límite</label>
                <input
                  v-model="descuento.fecha_limite"
                  type="date"
                  class="form-control"
                  :disabled="!permisosService.puede(MODULO, 'editar')"
                />
              </div>
              <div class="col-12 col-md-4">
                <label class="etiqueta-campo form-label">Monto del descuento (Q)</label>
                <input
                  v-model.number="descuento.monto_descuento"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                  :disabled="!permisosService.puede(MODULO, 'editar')"
                />
              </div>
              <div v-if="permisosService.puede(MODULO, 'editar')" class="col-12 col-md-4">
                <button
                  type="button"
                  class="btn btn-primary w-100"
                  :disabled="guardandoDescuento"
                  @click="guardarDescuento"
                >
                  {{ guardandoDescuento ? 'Guardando…' : 'Guardar descuento' }}
                </button>
              </div>
            </div>
            <p class="text-secondary small mb-0 mt-2">
              Si un pago se registra con fecha igual o anterior a la fecha límite, el sistema resta este monto a
              cada alumno del recibo. Deja la fecha vacía para no aplicar descuento en este ciclo.
            </p>
          </div>
        </div>

        <div v-if="permisosService.puede(MODULO, 'editar')" class="card shadow-sm mb-4">
          <div class="card-body">
            <h2 class="fs-6 fw-bold text-dark mb-3">Aplicar el mismo precio a todo un nivel</h2>
            <AvisoError :mensaje="errorAplicarNivel" variante="modal" />
            <div class="row align-items-end g-3">
              <div class="col-12 col-md-5">
                <label class="etiqueta-campo form-label">Nivel educativo</label>
                <select v-model.number="nivelParaAplicar" class="form-select">
                  <option :value="null" disabled>Selecciona…</option>
                  <option v-for="nivel in niveles" :key="nivel.id_nivel" :value="nivel.id_nivel">
                    {{ nivel.nombre }}
                  </option>
                </select>
              </div>
              <div class="col-12 col-md-4">
                <label class="etiqueta-campo form-label">Monto (Q)</label>
                <input v-model.number="montoParaAplicar" type="number" min="0" step="0.01" class="form-control" />
              </div>
              <div class="col-12 col-md-3">
                <button type="button" class="btn btn-outline-primary w-100" @click="solicitarAplicarNivel">
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="card shadow-sm">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Grado</th>
                  <th style="width: 220px" class="text-end">Monto (Q)</th>
                  <th v-if="permisosService.puede(MODULO, 'editar')" style="width: 140px"></th>
                </tr>
              </thead>
              <tbody v-if="cargandoPrecios">
                <tr>
                  <td colspan="3" class="text-center text-secondary py-4">Cargando precios…</td>
                </tr>
              </tbody>
              <tbody v-else-if="precios.length === 0">
                <tr>
                  <td colspan="3" class="text-center text-secondary py-4">No hay grados activos configurados.</td>
                </tr>
              </tbody>
              <tbody v-else>
                <tr v-for="fila in precios" :key="fila.id_grado">
                  <td class="fw-semibold text-dark">{{ fila.grado }}</td>
                  <td class="text-end">
                    <input
                      v-model.number="fila.monto"
                      type="number"
                      min="0"
                      step="0.01"
                      class="form-control form-control-sm text-end"
                      :disabled="!permisosService.puede(MODULO, 'editar')"
                    />
                  </td>
                  <td v-if="permisosService.puede(MODULO, 'editar')" class="text-center">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-primary"
                      :disabled="guardandoFilaId === fila.id_grado"
                      @click="guardarPrecio(fila)"
                    >
                      {{ guardandoFilaId === fila.id_grado ? 'Guardando…' : 'Guardar' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="errorGuardarFila" class="card-footer">
            <AvisoError :mensaje="errorGuardarFila" variante="modal" />
          </div>
        </div>
      </template>
    </div>

    <ModalConfirmacion
      id="modalConfirmarAplicarNivel"
      ref="refConfirmarAplicarNivel"
      icono="bi-cash-coin"
      titulo="Aplicar Precio a Todo el Nivel"
      :mensaje="`¿Deseas aplicar Q${Number(montoParaAplicar ?? 0).toFixed(2)} a los ${gradosDelNivelElegido.length} grado(s) de este nivel? Esto sobrescribirá su precio actual.`"
      texto-confirmar="Aplicar"
      texto-confirmando="Aplicando…"
      variante="primario"
      :confirmando="aplicando"
      @confirmar="confirmarAplicarNivel"
    />
  </div>
</template>

<style scoped>
.pagina-precios-inscripcion {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.etiqueta-campo {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--bs-dark);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pagina-precios-inscripcion .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-precios-inscripcion .form-control:focus,
.pagina-precios-inscripcion .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-precios-inscripcion thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
