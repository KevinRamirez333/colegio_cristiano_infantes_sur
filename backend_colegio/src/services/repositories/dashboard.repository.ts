// Fila del gráfico "Ingresos vs Egresos" del Dashboard: un mes del ciclo activo (o un mes
// real con movimientos del ciclo, aunque caiga fuera de sus fechas) con su ingreso/egreso
// total (0 si ese mes todavía no tiene movimientos).
export interface IngresoEgresoPorMes {
  mes: number;
  anio: number;
  ingresos: number;
  egresos: number;
}

// Totales de UN mes del ciclo activo, para las tarjetas cuando se elige otro mes en el
// selector del Dashboard.
export interface ResumenMes {
  mes: number;
  anio: number;
  ingresos: number;
  egresos: number;
}

// Fila del gráfico circular "Alumnos por Nivel" del Dashboard.
export interface AlumnosPorNivel {
  nivel: string;
  cantidad: number;
}

// Fila del listado rápido "Pagos de Hoy" del Dashboard.
export interface PagoDelDia {
  concepto: string;
  encargado: string;
  monto: number;
}

export interface RangoCiclo {
  fecha_inicio: string;
  fecha_fin: string;
}

export interface FechaActual {
  mes: number;
  anio: number;
}

export interface DashboardRepository {
  obtenerIngresosEgresosPorMes(idCiclo: number): Promise<IngresoEgresoPorMes[]>;
  obtenerResumenDeMes(idCiclo: number, mes: number, anio: number): Promise<ResumenMes>;
  obtenerAlumnosPorNivel(idCiclo: number): Promise<AlumnosPorNivel[]>;
  obtenerPagosDelDia(idCiclo: number): Promise<PagoDelDia[]>;
  obtenerRangoCiclo(idCiclo: number): Promise<RangoCiclo | null>;
  // CURDATE() del servidor de BD, no la fecha del navegador de quien consulta (mismo
  // motivo que ActividadRepositoryMySQL.sincronizarFinalizadas).
  obtenerFechaActual(): Promise<FechaActual>;
}
