import { Actividad } from '../repositories/domain/actividad';
import { HistorialPrecioActividad } from '../repositories/domain/historialPrecioActividad';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteActividadesProgramadas } from './reportes/reportesAcademicos/reportesActividades/actividadesProgramadas/datosReporteActividadesProgramadas';

export interface ActividadServiceInterface {
  crearActividad(actividad: Actividad, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerActividades(): Promise<Actividad[]>;
  obtenerActividadPorId(id: number): Promise<Actividad | null>;
  actualizarActividad(
    id: number,
    actividad: Actividad,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  activarActividad(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  anularActividad(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteActividadesProgramadas>;
  obtenerHistorialPrecio(idActividad: number): Promise<HistorialPrecioActividad[]>;
}
