<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import api from '@/services/api';
import permisosService from '@/services/permisos.service';
import AvisoExito from '@/components/alertas/AvisoExito.vue';
import AvisoError from '@/components/alertas/AvisoError.vue';
import TarjetasEstadisticas from '@/components/tarjetas/TarjetasEstadisticas.vue';
import TablaListado from '@/components/tablas/TablaListado.vue';
import CrearLibro from './CrearLibro.vue';
import EditarLibro from './EditarLibro.vue';
import type { Libro, DatosEdicionLibro, DatosNuevoLibro } from './tipos';
import { abrirModal } from '@/utils/modal';

const libros = ref<Libro[]>([]);
const cargando = ref(false);
const error = ref('');

async function cargarLibros() {
  cargando.value = true;
  error.value = '';

  try {
    const response = await api.get('/libros');
    libros.value = response.data;
  } catch (err) {
    error.value = 'No se pudieron cargar los libros';
  } finally {
    cargando.value = false;
  }
}

onMounted(() => {
  if (permisosService.puede('libros', 'ver')) {
    cargarLibros();
  }
});

const busqueda = ref('');
const filtroEstado = ref('');
const libroSeleccionado = ref<Libro | null>(null);
const refCrearLibro = ref<InstanceType<typeof CrearLibro> | null>(null);
const refEditarLibro = ref<InstanceType<typeof EditarLibro> | null>(null);
const guardandoCreacion = ref(false);
const errorCreacion = ref<string | null>(null);
const guardandoEdicion = ref(false);
const errorEdicion = ref<string | null>(null);
const idCambiandoEstado = ref<number | null>(null);

const refAvisoExito = ref<InstanceType<typeof AvisoExito> | null>(null);

const librosFiltrados = computed(() =>
  libros.value.filter((l) => {
    const coincideTexto = l.nombre.toLowerCase().includes(busqueda.value.toLowerCase());
    const coincideEstado = !filtroEstado.value || l.estado === filtroEstado.value;
    return coincideTexto && coincideEstado;
  }),
);

const totalActivos = computed(() => libros.value.filter((l) => l.estado === 'activo').length);
const totalInactivos = computed(() => libros.value.filter((l) => l.estado === 'inactivo').length);

const tarjetasEstadisticas = computed(() => [
  { etiqueta: 'Libros Activos', valor: totalActivos.value, icono: 'bi-check-circle', clase: 'bg-success-subtle text-success' },
  { etiqueta: 'Libros Inactivos', valor: totalInactivos.value, icono: 'bi-slash-circle', clase: 'bg-danger-subtle text-danger' },
  { etiqueta: 'Total de Libros', valor: libros.value.length, icono: 'bi-book', clase: 'bg-warning-subtle text-warning-emphasis' },
]);

function abrirCreacion() {
  errorCreacion.value = null;
  abrirModal('modalCrearLibro');
}

function abrirEdicion(libro: Libro) {
  errorEdicion.value = null;
  libroSeleccionado.value = libro;
  abrirModal('modalEditarLibro');
}

async function onGuardarLibro(datos: DatosNuevoLibro) {
  errorCreacion.value = null;
  guardandoCreacion.value = true;

  try {
    await api.post('/libros', {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      monto: datos.monto,
      existencias: datos.existencias,
    });
    refCrearLibro.value?.cerrar();
    await cargarLibros();
    refAvisoExito.value?.mostrar('Libro creado correctamente');
  } catch (err: any) {
    errorCreacion.value = err.response?.data?.message ?? 'No se pudo guardar el libro';
  } finally {
    guardandoCreacion.value = false;
  }
}

async function onEditarLibro(datos: DatosEdicionLibro) {
  errorEdicion.value = null;
  guardandoEdicion.value = true;

  try {
    await api.patch(`/libros/${datos.id_libro}`, {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      monto: datos.monto,
      existencias: datos.existencias,
    });
    refEditarLibro.value?.cerrar();
    await cargarLibros();
    refAvisoExito.value?.mostrar('Libro actualizado correctamente');
  } catch (err: any) {
    errorEdicion.value = err.response?.data?.message ?? 'No se pudo actualizar el libro';
  } finally {
    guardandoEdicion.value = false;
  }
}

async function alternarEstadoLibro(libro: Libro) {
  idCambiandoEstado.value = libro.id_libro;
  error.value = '';

  try {
    const activo = libro.estado !== 'activo';
    await api.patch(`/libros/${libro.id_libro}/estado`, { activo });
    await cargarLibros();
  } catch (err) {
    error.value = 'No se pudo cambiar el estado del libro';
  } finally {
    idCambiandoEstado.value = null;
  }
}
</script>

<template>
  <div class="pagina-libros min-vh-100 bg-light">
    <AvisoExito ref="refAvisoExito" />

    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Gestión de Libros</h1>
        <p class="text-secondary mb-0">Crear, modificar y desactivar los libros del catálogo de librería.</p>
      </div>

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div v-if="permisosService.puede('libros', 'ver')" class="d-flex flex-wrap gap-2">
          <div class="input-group" style="max-width: 280px">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              v-model="busqueda"
              type="text"
              class="form-control"
              placeholder="Buscar por nombre…"
            />
          </div>
          <select v-model="filtroEstado" class="form-select" style="max-width: 180px">
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>
        <button
          v-if="permisosService.puede('libros', 'crear')"
          type="button"
          class="btn btn-primary"
          @click="abrirCreacion"
        >
          <i class="bi bi-plus-lg me-1"></i>Nuevo Libro
        </button>
      </div>

      <AvisoError :mensaje="error" variante="pagina" />

      <div v-if="!permisosService.puede('libros', 'ver')" class="alert alert-secondary">
        No tienes permiso para ver el listado de libros.
      </div>

      <template v-else>
      <TarjetasEstadisticas :tarjetas="tarjetasEstadisticas" />

      <TablaListado
        :items="librosFiltrados"
        :cargando="cargando"
        :cantidad-columnas="6"
        nombre-entidad-plural="libros"
        :total-sin-filtrar="libros.length"
        :total-activos="totalActivos"
        :total-inactivos="totalInactivos"
      >
        <template #encabezado>
          <tr>
            <th>Nombre</th>
            <th>Descripción</th>
            <th class="text-end">Precio</th>
            <th class="text-end">Existencias</th>
            <th>Estado</th>
            <th class="text-center">Acciones</th>
          </tr>
        </template>
        <template #fila="{ item: libro }">
          <tr>
            <td class="fw-semibold text-dark text-capitalize">{{ libro.nombre }}</td>
            <td class="text-secondary">{{ libro.descripcion || '—' }}</td>
            <td class="text-end">Q{{ Number(libro.monto).toFixed(2) }}</td>
            <td class="text-end">{{ libro.existencias }}</td>
            <td>
              <span
                class="badge rounded-pill"
                :class="libro.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
              >
                {{ libro.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
              </span>
            </td>
            <td class="text-center">
              <div class="btn-group" role="group">
                <button
                  v-if="permisosService.puede('libros', 'editar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  title="Editar"
                  @click="abrirEdicion(libro)"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  v-if="permisosService.puede('libros', libro.estado === 'activo' ? 'desactivar' : 'activar')"
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  :title="libro.estado === 'activo' ? 'Desactivar' : 'Activar'"
                  :disabled="idCambiandoEstado === libro.id_libro"
                  @click="alternarEstadoLibro(libro)"
                >
                  <i class="bi" :class="libro.estado === 'activo' ? 'bi-slash-circle' : 'bi-check-circle'"></i>
                </button>
              </div>
            </td>
          </tr>
        </template>
      </TablaListado>
      </template>
    </div>

    <CrearLibro
      ref="refCrearLibro"
      :guardando="guardandoCreacion"
      :error="errorCreacion"
      @guardar="onGuardarLibro"
    />

    <EditarLibro
      ref="refEditarLibro"
      :libro="libroSeleccionado"
      :guardando="guardandoEdicion"
      :error="errorEdicion"
      @guardar="onEditarLibro"
    />
  </div>
</template>

<style scoped>
/* La paleta institucional (--bs-primary/--bs-dark/etc.) ya no se redeclara
   aquí: vive una sola vez en src/assets/tema.css (:root) y se hereda. */
.pagina-libros {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}

.pagina-libros .btn-primary {
  --bs-btn-bg: var(--bs-primary);
  --bs-btn-border-color: var(--bs-primary);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-libros .btn-outline-secondary {
  --bs-btn-color: var(--bs-dark);
  --bs-btn-hover-bg: var(--bs-dark);
  --bs-btn-hover-border-color: var(--bs-dark);
}

.pagina-libros .form-control:focus,
.pagina-libros .form-select:focus {
  border-color: var(--bs-primary);
  box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.15);
}

.pagina-libros thead th {
  background: var(--bs-dark);
  color: #fff;
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: none;
}
</style>
