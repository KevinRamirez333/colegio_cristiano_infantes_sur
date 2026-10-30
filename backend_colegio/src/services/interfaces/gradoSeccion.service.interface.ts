import { GradoSeccion } from '../repositories/domain/gradoSeccion';
import { Inscripcion } from '../repositories/domain/inscripcion';
import { InfoAutorBitacora } from '../repositories/domain/bitacora';

export interface GradoSeccionServiceInterface {
  crear(gradoSeccion: GradoSeccion, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerPorCiclo(idCiclo: number): Promise<GradoSeccion[]>;
  obtenerPorId(id: number): Promise<GradoSeccion | null>;
  // Inscripciones (activas e inactivas) de la sección, con el nombre del alumno.
  obtenerAlumnosDeSeccion(id: number): Promise<Inscripcion[]>;
  actualizarCapacidad(id: number, capacidad: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  activar(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivar(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
}
