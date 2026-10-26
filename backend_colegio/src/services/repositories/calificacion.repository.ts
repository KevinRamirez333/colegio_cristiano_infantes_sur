import { Calificacion } from './domain/calificacion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface NotaParaGuardar {
  id_inscripcion: number;
  id_materia: number;
  bimestre: number;
  nota: number;
  motivo: string | null; // solo se exige si la nota ya existía y cambió
  descripcion_resumen: string; // ej. "Juan Pérez - Matemáticas - Primero A - Bimestre 2"
}

export interface CalificacionRepository {
  obtenerNotasDeInscripcion(idInscripcion: number): Promise<Calificacion[]>;
  guardarNotasEnLote(notas: NotaParaGuardar[], infoAutor: InfoAutorBitacora): Promise<void>;
}
