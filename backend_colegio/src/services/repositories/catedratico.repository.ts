import { Catedratico } from './domain/catedratico';
import { InfoAutorBitacora } from './domain/bitacora';

// Fila para el selector de catedráticos (/catedraticos/selector): solo lo mínimo que
// necesitan los buscadores de horarios, reporte de horarios y recepción, sin el dpi ni
// el resto de datos del listado completo. Ya viene filtrado solo a catedráticos activos,
// por eso no trae el campo estado.
export interface CatedraticoSelector {
  id_empleado: number;
  nombre: string;
  apellido: string;
}

export interface CatedraticoRepository {
  obtenerCatedraticos(): Promise<Catedratico[]>;
  obtenerCatedraticosSelector(): Promise<CatedraticoSelector[]>;
  obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null>;
  marcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desmarcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void>;
}
