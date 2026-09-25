import { Suspension } from './domain/suspension';

// Fila para el reporte "Suspensiones por Periodo": trae el nombre del alumno ya
// resuelto (JOIN con alumnos) porque el PDF se arma en el servidor y no tiene
// ese catálogo a la mano, mismo criterio que FilaRecepcionParaReporte.
export interface FilaSuspensionParaReporte {
  alumno: string;
  motivo: string;
  fecha_inicio: string | Date;
  fecha_fin: string | Date;
  estado: 'activa' | 'anulada' | 'finalizada';
}

export interface SuspensionRepository {
  crearSuspension(suspension: Suspension): Promise<number>;
  obtenerSuspensionesPorCiclo(idCiclo: number): Promise<Suspension[]>;
  obtenerSuspensionPorId(id: number): Promise<Suspension | null>;
  editarSuspension(id: number, suspension: Suspension): Promise<void>;
  activarSuspension(id: number): Promise<void>;
  anularSuspension(id: number): Promise<void>;
  obtenerSuspensionesParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaSuspensionParaReporte[]>;
}
