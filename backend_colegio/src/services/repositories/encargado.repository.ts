import { Encargado } from './domain/encargado';
import { AlumnoDeEncargado } from './domain/alumnoDeEncargado';

// Fila del reporte "Encargados por Grado/Sección": LEFT JOIN a alumno_encargado/
// encargados desde inscripciones, así que id_encargado viene null cuando el alumno no
// tiene ningún encargado activo vinculado (el servicio lo agrupa aparte en vez de
// descartarlo). Un alumno con varios encargados (madre y padre) produce una fila por
// cada uno.
export interface EncargadoGradoFila {
  id_alumno: string;
  alumno_nombre: string;
  alumno_apellido: string;
  seccion: string;
  id_encargado: number | null;
  encargado_nombre: string | null;
  encargado_apellido: string | null;
  telefono: string | null;
  direccion: string | null;
}

export interface EncargadoRepository {
  crearEncargado(encargado: Encargado): Promise<number>;
  obtenerEncargados(): Promise<Encargado[]>;
  obtenerEncargadoPorId(id: number): Promise<Encargado | null>;
  actualizarEncargado(id: number, encargado: Encargado): Promise<void>;
  activarEncargado(id: number): Promise<void>;
  desactivarEncargado(id: number): Promise<void>;
  obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]>;
  // idGradoSeccion null = todas las secciones del grado.
  obtenerEncargadosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idGradoSeccion: number | null,
  ): Promise<EncargadoGradoFila[]>;
}
