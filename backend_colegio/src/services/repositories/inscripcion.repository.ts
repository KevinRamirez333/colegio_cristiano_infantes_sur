import { Inscripcion } from './domain/inscripcion';
import { InfoAutorBitacora } from './domain/bitacora';

export interface TrasladoInscripcion {
  id_traslado: number;
  id_inscripcion: number;
  grado_origen: string;
  seccion_origen: string;
  grado_destino: string;
  seccion_destino: string;
  observacion: string | null;
  fecha_traslado: string;
}

// Fila del reporte "Alumnos Inscritos": a diferencia de Inscripcion (que solo trae el
// nombre concatenado, reutilizado por varios módulos), esta sí trae los datos propios
// del alumno que pide el reporte (cui, fecha de nacimiento, género).
export interface AlumnoInscritoFila {
  id_alumno: string;
  nombre: string;
  apellido: string;
  cui: string | null;
  fecha_nacimiento: string | Date | null;
  genero: 'M' | 'F' | null;
  seccion: string;
}

export interface InscripcionRepository {
  crearOReactivarInscripcion(
    idAlumno: string,
    idGradoSeccion: number,
    idCiclo: number,
    fechaInscripcion: string,
    infoAutor: InfoAutorBitacora,
    motivoDeLaFecha: string | null,
  ): Promise<number>;
  obtenerInscripcionesPorCiclo(idCiclo: number): Promise<Inscripcion[]>;
  obtenerInscripcionPorId(id: number): Promise<Inscripcion | null>;
  obtenerInscripcionActivaDeAlumnoEnCiclo(idAlumno: string, idCiclo: number): Promise<Inscripcion | null>;
  obtenerInscripcionesActivasPorGradoYCiclo(idGrado: number, idCiclo: number): Promise<Inscripcion[]>;
  // El ciclo ya no se pasa aparte: id_grado_seccion ya lo implica.
  obtenerInscripcionesActivasPorGradoSeccion(idGradoSeccion: number): Promise<Inscripcion[]>;
  // Activas e inactivas (las activas primero). Para el listado de alumnos de una sección.
  obtenerInscripcionesDeGradoSeccion(idGradoSeccion: number): Promise<Inscripcion[]>;
  activarInscripcion(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarInscripcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  // Cambia la sección, guarda el historial de traslados y registra la bitácora en una sola
  // transacción. El motivo se guarda como observación del traslado.
  trasladarInscripcion(
    id: number,
    idGradoSeccionDestino: number,
    motivo: string,
    fechaTraslado: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<void>;
  obtenerTrasladosDeInscripcion(idInscripcion: number): Promise<TrasladoInscripcion[]>;
  // idGradoSeccion null = todas las secciones del grado.
  obtenerAlumnosInscritosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idGradoSeccion: number | null,
  ): Promise<AlumnoInscritoFila[]>;
}
