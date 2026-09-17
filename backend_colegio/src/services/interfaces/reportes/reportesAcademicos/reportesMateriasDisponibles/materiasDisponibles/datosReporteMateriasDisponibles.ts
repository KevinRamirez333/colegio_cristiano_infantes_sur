export interface MateriaDisponibleReporte {
  nombre: string;
}

// Una tabla por grado: si se pidió un grado puntual, un único elemento (vacío si ese
// grado no tiene materias asignadas); si se pidió "todos los grados", una por cada
// grado que tenga al menos una materia asignada.
export interface TablaGradoReporteMaterias {
  grado: string;
  nivel: string;
  materias: MateriaDisponibleReporte[];
}

export interface DatosReporteMateriasDisponibles {
  todosLosGrados: boolean;
  tablas: TablaGradoReporteMaterias[];
}
