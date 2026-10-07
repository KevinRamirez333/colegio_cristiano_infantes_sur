import { CicloEscolar } from './domain/cicloEscolar';
import { HistorialAnulacionCiclo } from './domain/historialAnulacionCiclo';
import {
  CambioFechaFinCiclo,
  HistorialFechaFinCiclo,
  UltimoMovimientoCiclo,
} from './domain/historialFechaFinCiclo';

export interface CicloEscolarRepository {
  crear(ciclo: CicloEscolar): Promise<number>;
  // Catálogo para el resto de pantallas: no incluye los ciclos anulados.
  obtenerCiclos(): Promise<CicloEscolar[]>;
  // Solo para la gestión del ciclo escolar: incluye los anulados para poder mostrarlos
  // (badge ANULADO y motivo de la anulación) y no perder su trazabilidad.
  obtenerTodosCiclos(): Promise<CicloEscolar[]>;
  obtenerCicloPorId(id: number): Promise<CicloEscolar | null>;
  existeCicloNoAnuladoPorAnio(anio: number): Promise<boolean>;
  // Si cambia la fecha de fin se manda `cambioFechaFin` y el cambio y su bitácora se
  // guardan juntos en una transacción.
  actualizarCiclo(id: number, ciclo: CicloEscolar, cambioFechaFin?: CambioFechaFinCiclo): Promise<void>;
  obtenerUltimoMovimiento(id: number): Promise<UltimoMovimientoCiclo>;
  obtenerHistorialFechaFin(idCiclo: number): Promise<HistorialFechaFinCiclo[]>;
  cerrarCiclo(id: number): Promise<void>;
  reabrirCiclo(id: number): Promise<void>;
  cerrarTodosMenos(id: number | null): Promise<void>;
  // Nombres de los módulos donde el ciclo tiene al menos un registro vigente (no anulado).
  // No cuenta cuántos: basta saber que existe, para explicar por qué no se puede anular.
  obtenerModulosConRegistrosVigentes(id: number): Promise<string[]>;
  // La fecha y hora de la anulación las sella la BD (NOW()), no el cliente.
  anular(id: number, idUsuario: number, motivo: string): Promise<void>;
  obtenerHistorialAnulacion(idCiclo: number): Promise<HistorialAnulacionCiclo[]>;
}
