import { NivelEducativo } from '../repositories/domain/nivelEducativo';
import { HistorialPrecioMensualidad } from '../repositories/domain/historialPrecioMensualidad';

export interface NivelEducativoServiceInterface {
  crearNivel(nivel: NivelEducativo): Promise<number>;
  obtenerNiveles(): Promise<NivelEducativo[]>;
  obtenerNivelPorId(id: number): Promise<NivelEducativo | null>;
  // motivo/fechaModificacion solo son obligatorios cuando cambia monto_mensual respecto
  // al valor guardado; en ese caso se audita en historial_precio_mensualidad.
  actualizarNivel(
    id: number,
    nivel: NivelEducativo,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string | null,
  ): Promise<void>;
  activarNivel(id: number): Promise<void>;
  desactivarNivel(id: number): Promise<void>;
  obtenerHistorialPrecio(idNivel: number): Promise<HistorialPrecioMensualidad[]>;
}
