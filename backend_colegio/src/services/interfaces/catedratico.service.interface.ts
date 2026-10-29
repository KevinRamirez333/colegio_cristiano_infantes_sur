import { Catedratico } from '../repositories/domain/catedratico';
import { AsignacionDocente } from '../repositories/domain/asignacionDocente';
import { ResultadoAsignacionMasiva } from '../repositories/domain/resultadoAsignacionMasiva';
import { CatedraticoSelector } from '../repositories/catedratico.repository';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface CatedraticoServiceInterface {
  obtenerCatedraticos(): Promise<Catedratico[]>;
  obtenerCatedraticosSelector(): Promise<CatedraticoSelector[]>;
  obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null>;
  marcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desmarcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerAsignacionesDelCatedratico(idEmpleado: number): Promise<AsignacionDocente[]>;
  asignarGradoCompletoACatedratico(
    idEmpleado: number,
    idGradoSeccion: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<ResultadoAsignacionMasiva>;
  asignarMateriaATodosLosGradosACatedratico(
    idEmpleado: number,
    idMateria: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<ResultadoAsignacionMasiva>;
}
