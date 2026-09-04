import { NivelEducativo } from './domain/nivelEducativo';
import { HistorialPrecioMensualidad } from './domain/historialPrecioMensualidad';

export interface NivelEducativoRepository {
  crearNivel(nivel: NivelEducativo): Promise<number>;
  obtenerNiveles(): Promise<NivelEducativo[]>;
  obtenerNivelPorId(id: number): Promise<NivelEducativo | null>;
  obtenerNivelPorNombre(nombre: string): Promise<NivelEducativo | null>;
  actualizarNivel(id: number, nivel: NivelEducativo): Promise<void>;
  // Edición que además cambia monto_mensual: actualiza y deja constancia en
  // historial_precio_mensualidad dentro de la misma transacción.
  actualizarNivelConHistorial(
    id: number,
    nivel: NivelEducativo,
    idUsuario: number,
    montoAnterior: number,
    motivo: string,
    fechaModificacion: string,
  ): Promise<void>;
  activarNivel(id: number): Promise<void>;
  desactivarNivel(id: number): Promise<void>;
  obtenerHistorialPrecio(idNivel: number): Promise<HistorialPrecioMensualidad[]>;
}
