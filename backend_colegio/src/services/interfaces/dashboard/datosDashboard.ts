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
