import { Actividad } from '../repositories/domain/actividad';
import { DatosReporteActividadesProgramadas } from './reportes/reportesAcademicos/reportesActividades/actividadesProgramadas/datosReporteActividadesProgramadas';

export interface ActividadServiceInterface {
  crearActividad(actividad: Actividad): Promise<number>;
  obtenerActividades(): Promise<Actividad[]>;
  obtenerActividadPorId(id: number): Promise<Actividad | null>;
  actualizarActividad(id: number, actividad: Actividad): Promise<void>;
  activarActividad(id: number): Promise<void>;
  anularActividad(id: number): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteActividadesProgramadas>;
}
