import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from './domain/precioInscripcion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface PrecioInscripcionRepository {
  obtenerPreciosPorCiclo(idCiclo: number): Promise<PrecioInscripcionGrado[]>;
  // Un solo monto para uno o varios grados (un grado = edición/creación puntual desde
  // la tabla; varios grados = "aplicar a todo un nivel" desde el modal de creación).
  // Compara contra el estado actual y clasifica cada grado antes de escribir nada:
  // sin precio -> se inserta; con precio igual -> no se toca (no exige motivo); con
  // precio distinto -> se actualiza y se exige motivo, dejando una fila en la bitácora
  // por cada grado afectado. Motivo solo es obligatorio si al menos un grado de la lista
  // realmente va a cambiar de precio.
  guardarPrecios(
    idGrados: number[],
    idCiclo: number,
    monto: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  cambiarEstado(idPrecioInscripcion: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]>;
}
