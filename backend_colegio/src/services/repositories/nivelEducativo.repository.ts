import { NivelEducativo } from './domain/nivelEducativo';
import { HistorialPrecioMensualidad } from './domain/historialPrecioMensualidad';
import { InfoAutorBitacora } from './domain/bitacora';

export interface NivelEducativoRepository {
  crearNivel(nivel: NivelEducativo, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerNiveles(): Promise<NivelEducativo[]>;
  obtenerNivelPorId(id: number): Promise<NivelEducativo | null>;
  obtenerNivelPorNombre(nombre: string): Promise<NivelEducativo | null>;
  // motivo solo es obligatorio cuando cambia monto_mensual respecto al valor guardado.
  actualizarNivel(id: number, nivel: NivelEducativo, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void>;
  activarNivel(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarNivel(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idNivel: number): Promise<HistorialPrecioMensualidad[]>;
}
