import { Calificacion } from './domain/calificacion';

export interface NotaParaGuardar {
  id_inscripcion: number;
  id_materia: number;
  bimestre: number;
  nota: number;
}

export interface CalificacionRepository {
  obtenerNotasDeInscripcion(idInscripcion: number): Promise<Calificacion[]>;
  guardarNotasEnLote(notas: NotaParaGuardar[]): Promise<void>;
}
