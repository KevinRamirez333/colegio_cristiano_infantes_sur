import { Uniforme } from './domain/uniforme';
import { HistorialPrecioUniforme } from './domain/historialPrecioUniforme';

export interface UniformeRepository {
  crearUniforme(uniforme: Uniforme): Promise<number>;
  obtenerUniformes(): Promise<Uniforme[]>;
  obtenerUniformePorId(id: number): Promise<Uniforme | null>;
  obtenerUniformePorNombre(nombre: string): Promise<Uniforme | null>;
  // motivo/fechaModificacion solo son obligatorios cuando el monto cambia respecto al
  // valor actual; si nombre/descripción/existencias cambian pero el monto no, se ignoran.
  actualizarUniforme(
    id: number,
    uniforme: Uniforme,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void>;
  activarUniforme(id: number): Promise<void>;
  desactivarUniforme(id: number): Promise<void>;
  obtenerHistorialPrecio(idUniforme: number): Promise<HistorialPrecioUniforme[]>;
}
