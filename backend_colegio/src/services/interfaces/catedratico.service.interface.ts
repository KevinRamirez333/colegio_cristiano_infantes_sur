import { Catedratico } from '../repositories/domain/catedratico';
import { AsignacionDocente } from '../repositories/domain/asignacionDocente';
import { ResultadoAsignacionMasiva } from '../repositories/domain/resultadoAsignacionMasiva';

export interface CatedraticoServiceInterface {
  obtenerCatedraticos(): Promise<Catedratico[]>;
  obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null>;
  marcarCatedratico(idEmpleado: number): Promise<void>;
  desmarcarCatedratico(idEmpleado: number): Promise<void>;
  obtenerAsignacionesDelCatedratico(idEmpleado: number): Promise<AsignacionDocente[]>;
  asignarGradoCompletoACatedratico(
    idEmpleado: number,
    idGrado: number,
    idSeccion: number,
  ): Promise<ResultadoAsignacionMasiva>;
  asignarMateriaATodosLosGradosACatedratico(
    idEmpleado: number,
    idMateria: number,
  ): Promise<ResultadoAsignacionMasiva>;
}
