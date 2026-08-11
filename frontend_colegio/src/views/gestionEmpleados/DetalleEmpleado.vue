<script setup lang="ts">
import ModalBase from '@/components/modales/ModalBase.vue';
import type { Empleado } from './tipos';

defineProps<{
  empleado: Empleado | null;
}>();

// fecha_ingreso llega como fecha/hora completa (ver EditarEmpleado.vue), se recorta a yyyy-MM-dd.
function formatearFecha(fecha: string | null): string {
  return fecha ? String(fecha).slice(0, 10) : '—';
}
</script>

<template>
  <ModalBase
    id="modalDetalleEmpleado"
    icono="bi-person-lines-fill"
    titulo="Detalle del Empleado"
    ocultar-accion-guardar
  >
    <div v-if="empleado" class="row g-3">
      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Nombre completo</span>
        <span class="valor-campo">{{ empleado.nombre }} {{ empleado.apellido }}</span>
      </div>
      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Estado</span>
        <span
          class="badge rounded-pill"
          :class="empleado.estado === 'activo' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'"
        >
          {{ empleado.estado === 'activo' ? 'ACTIVO' : 'INACTIVO' }}
        </span>
      </div>

      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Tipo de Empleado</span>
        <span class="valor-campo">{{ empleado.tipo }}</span>
      </div>
      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Cargo</span>
        <span class="valor-campo">{{ empleado.cargo }}</span>
      </div>

      <div class="col-md-6">
        <span class="etiqueta-campo d-block">DPI</span>
        <span class="valor-campo">{{ empleado.dpi || '—' }}</span>
      </div>
      <div class="col-md-6">
        <span class="etiqueta-campo d-block">NIT</span>
        <span class="valor-campo">{{ empleado.nit || '—' }}</span>
      </div>

      <div class="col-12">
        <span class="etiqueta-campo d-block">Dirección</span>
        <span class="valor-campo">{{ empleado.direccion || '—' }}</span>
      </div>

      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Teléfono</span>
        <span class="valor-campo">{{ empleado.telefono }}</span>
      </div>
      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Fecha de Ingreso</span>
        <span class="valor-campo">{{ formatearFecha(empleado.fecha_ingreso) }}</span>
      </div>

      <div class="col-md-6">
        <span class="etiqueta-campo d-block">Salario Base</span>
        <span class="valor-campo">Q{{ Number(empleado.salario_base).toFixed(2) }}</span>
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

.valor-campo {
  font-size: 0.95rem;
  color: #1f2937;
}
</style>
