import { IngresoEgresoPorMes, AlumnosPorNivel, PagoDelDia } from '../../repositories/dashboard.repository';

export interface AlumnoMoroso {
  alumno: string;
  grado: string;
  seccion: string;
}

export interface ActividadProxima {
  id_actividad: number;
  nombre: string;
  fecha_actividad: string | Date | null;
  hora_inicio: string | null;
}

export interface DatosDashboard {
  ciclo: {
    id_ciclo: number;
    anio: number;
    descripcion: string | null;
  };
  estudiantesActivos: number;
  docentesActivos: number;
  // Mes y año de hoy según la BD: es el mes que el selector del frontend deja elegido por
  // defecto (el año hace falta porque el selector puede incluir meses reales con
  // movimientos fuera del año del ciclo, ej. diciembre del año anterior). ingresosMes/
  // egresosMes son los de ese mes; al elegir otro en el selector se piden aparte
  // (GET /dashboard/resumen-mensual).
  mesActual: number;
  anioActual: number;
  ingresosMes: number;
  egresosMes: number;
  ingresosEgresosPorMes: IngresoEgresoPorMes[];
  alumnosPorNivel: AlumnosPorNivel[];
  // Alumnos que aún deben la mensualidad del mes calendario anterior (ej. si hoy es
  // septiembre, los que no pagaron agosto). Vacío si el mes anterior queda fuera del
  // ciclo activo (no hay mensualidad que exigir de un mes que el ciclo no cubre).
  morosidad: {
    mes: number;
    anio: number;
    alumnos: AlumnoMoroso[];
  };
  pagosDelDia: PagoDelDia[];
  actividadesProximas: ActividadProxima[];
}
