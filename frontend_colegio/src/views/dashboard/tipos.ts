export interface IngresoEgresoPorMes {
  mes: number;
  anio: number;
  ingresos: number;
  egresos: number;
}

export interface AlumnosPorNivel {
  nivel: string;
  cantidad: number;
}

export interface PagoDelDia {
  concepto: string;
  encargado: string;
  monto: number;
}

export interface AlumnoMoroso {
  alumno: string;
  grado: string;
  seccion: string;
}

export interface ActividadProxima {
  id_actividad: number;
  nombre: string;
  fecha_actividad: string | null;
  hora_inicio: string | null;
}

/** Forma que expone GET /dashboard/resumen-mensual?mes=N&anio=AAAA (un mes puntual del ciclo). */
export interface ResumenMensual {
  mes: number;
  anio: number;
  ingresos: number;
  egresos: number;
}

/** Forma que expone GET /dashboard: se recalcula como máximo cada 5 minutos en el
 *  backend (caché en memoria con TTL), así que no hay problema en pedirla de nuevo
 *  cada vez que se entra a esta pantalla. */
export interface DatosDashboard {
  ciclo: {
    id_ciclo: number;
    anio: number;
    descripcion: string | null;
  };
  estudiantesActivos: number;
  docentesActivos: number;
  /** Mes y año de hoy (según la BD): mes elegido por defecto en el selector. El año hace
   *  falta porque la serie puede incluir meses de otro año (cobros de diciembre del año
   *  anterior para este ciclo). */
  mesActual: number;
  anioActual: number;
  ingresosMes: number;
  egresosMes: number;
  ingresosEgresosPorMes: IngresoEgresoPorMes[];
  alumnosPorNivel: AlumnosPorNivel[];
  morosidad: {
    mes: number;
    anio: number;
    alumnos: AlumnoMoroso[];
  };
  pagosDelDia: PagoDelDia[];
  actividadesProximas: ActividadProxima[];
}
