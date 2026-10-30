import { Suspension } from './domain/suspension';
import { InfoAutorBitacora } from './domain/bitacora';
import { HistorialAnulacion } from './domain/historialAnulacion';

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
  crearSuspension(suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerSuspensionesPorCiclo(idCiclo: number): Promise<Suspension[]>;
  obtenerSuspensionPorId(id: number): Promise<Suspension | null>;
  editarSuspension(id: number, suspension: Suspension, infoAutor: InfoAutorBitacora): Promise<void>;
  // motivoAnulacion es el motivo de la bitácora; no confundir con Suspension.motivo (la razón de la suspensión).
  // Una suspensión anulada no se reactiva.
  anularSuspension(id: number, infoAutor: InfoAutorBitacora, motivoAnulacion: string): Promise<void>;
  obtenerHistorialAnulacion(idSuspension: number): Promise<HistorialAnulacion[]>;
  obtenerSuspensionesParaReporte(fechaInicio: string, fechaFin: string): Promise<FilaSuspensionParaReporte[]>;
}
