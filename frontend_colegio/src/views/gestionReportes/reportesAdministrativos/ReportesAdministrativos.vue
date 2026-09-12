<script setup lang="ts">
// Aún no hay reportes administrativos definidos. Cuando se agregue el primero,
// seguir el mismo patrón que reportesFinancieros: una subcarpeta por reporte con
// su propia tarjeta autocontenida, importada aquí desde este archivo orquestador.
</script>

<template>
  <div class="pagina-reportes-administrativos min-vh-100 bg-light">
    <div class="container-fluid p-4">
      <div class="mb-4">
        <h1 class="fuente-marca fs-4 text-dark mb-1">Reportes Administrativos</h1>
        <p class="text-secondary mb-0">Generación de reportes del área administrativa del colegio.</p>
      </div>

      <div class="alert alert-secondary">Todavía no hay reportes administrativos disponibles.</div>
    </div>
  </div>
</template>

<style scoped>
.pagina-reportes-administrativos {
  font-family: 'Source Sans 3', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  color: #1f2937;
}

.fuente-marca {
  font-family: Merriweather, Georgia, serif;
}
</style>
