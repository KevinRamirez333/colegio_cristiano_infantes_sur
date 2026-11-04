import { Encargado } from './domain/encargado';
import { AlumnoDeEncargado } from './domain/alumnoDeEncargado';
import { InfoAutorBitacora } from './domain/bitacora';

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

// Fila para el selector de encargados (/encargados/selector): solo lo que necesitan los
// buscadores de pagos, entrega-documentos y el modal de encargados de un alumno, sin
// dirección ni el resto de datos del encargado. Se incluye teléfono porque
// EncargadosDeAlumno.vue lo necesita para distinguir encargados homónimos. Ya viene
// filtrado solo a encargados activos, por eso no trae el campo estado.
export interface EncargadoSelector {
  id_encargado: number;
  nombre: string;
  apellido: string;
  dpi: string;
  telefono: string | null;
}

export interface EncargadoRepository {
  crearEncargado(encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerEncargados(): Promise<Encargado[]>;
  obtenerEncargadosSelector(): Promise<EncargadoSelector[]>;
  obtenerEncargadoPorId(id: number): Promise<Encargado | null>;
  actualizarEncargado(id: number, encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<void>;
  activarEncargado(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarEncargado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]>;
  // true solo si el encargado está activo y su vínculo con el alumno también lo está.
  existeVinculoActivo(idAlumno: string, idEncargado: number): Promise<boolean>;
  // idGradoSeccion null = todas las secciones del grado.
  obtenerEncargadosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idGradoSeccion: number | null,
  ): Promise<EncargadoGradoFila[]>;
}
