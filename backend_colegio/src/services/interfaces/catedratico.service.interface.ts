import { Catedratico } from '../repositories/domain/catedratico';
import { AsignacionDocente } from '../repositories/domain/asignacionDocente';
import { ResultadoAsignacionMasiva } from '../repositories/domain/resultadoAsignacionMasiva';
import { CatedraticoSelector } from '../repositories/catedratico.repository';

export interface CatedraticoServiceInterface {
  obtenerCatedraticos(): Promise<Catedratico[]>;
  obtenerCatedraticosSelector(): Promise<CatedraticoSelector[]>;
  obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null>;
  marcarCatedratico(idEmpleado: number): Promise<void>;
  desmarcarCatedratico(idEmpleado: number): Promise<void>;
  obtenerAsignacionesDelCatedratico(idEmpleado: number): Promise<AsignacionDocente[]>;
  asignarGradoCompletoACatedratico(
    idEmpleado: number,
    idGradoSeccion: number,
  ): Promise<ResultadoAsignacionMasiva>;
  asignarMateriaATodosLosGradosACatedratico(
    idEmpleado: number,
    idMateria: number,
  ): Promise<ResultadoAsignacionMasiva>;
}
