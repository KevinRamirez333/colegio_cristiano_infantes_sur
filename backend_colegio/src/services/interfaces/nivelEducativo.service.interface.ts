import { NivelEducativo } from '../repositories/domain/nivelEducativo';
import { HistorialPrecioMensualidad } from '../repositories/domain/historialPrecioMensualidad';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface NivelEducativoServiceInterface {
  crearNivel(nivel: NivelEducativo, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerNiveles(): Promise<NivelEducativo[]>;
  obtenerNivelPorId(id: number): Promise<NivelEducativo | null>;
  // motivo solo es obligatorio cuando cambia monto_mensual respecto al valor guardado.
  actualizarNivel(id: number, nivel: NivelEducativo, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  activarNivel(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarNivel(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idNivel: number): Promise<HistorialPrecioMensualidad[]>;
}
