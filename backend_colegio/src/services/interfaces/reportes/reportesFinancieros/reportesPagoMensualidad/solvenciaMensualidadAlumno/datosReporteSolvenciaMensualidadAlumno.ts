import { CicloEscolar } from '../../../../../repositories/domain/cicloEscolar';
import { SolvenciaMesFila } from '../../../../../repositories/domain/controlMensualidad';

export interface DatosReporteSolvenciaMensualidadAlumno {
  idAlumno: string;
  alumno: string;
  grado: string;
  seccion: string;
  ciclo: CicloEscolar;
  filas: SolvenciaMesFila[];
  mesesPagados: number;
  mesesPendientes: number;
  totalPagado: number;
}
