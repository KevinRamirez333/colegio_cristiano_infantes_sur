import { Encargado } from '../repositories/domain/encargado';
import { EncargadoSelector } from '../repositories/encargado.repository';
import { AlumnoDeEncargado } from '../repositories/domain/alumnoDeEncargado';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';
import { DatosReporteEncargadosGrado } from './reportes/reportesAdministrativos/reportesEncargados/encargadosGrado/datosReporteEncargadosGrado';

export interface EncargadoServiceInterface {
  crearEncargado(encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEncargados(): Promise<Encargado[]>;
  obtenerEncargadosSelector(): Promise<EncargadoSelector[]>;
  obtenerEncargadoPorId(id: number): Promise<Encargado | null>;
  actualizarEncargado(id: number, encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<void>;
  activarEncargado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarEncargado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]>;
  // idGradoSeccion null = todas las secciones del grado.
  generarDatosReporteEncargadosGrado(
    idGrado: number,
    idGradoSeccion: number | null,
  ): Promise<DatosReporteEncargadosGrado>;
}
