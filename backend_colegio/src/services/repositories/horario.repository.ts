import { Horario } from './domain/horario';
import { InfoAutorBitacora } from './domain/bitacora';

export interface ChoqueHorario {
  dia: string;
  hora_inicio: string;
  hora_fin: string;
  materia: string;
}

// Fila para el reporte de Horarios: trae id_grado_seccion (no solo el nombre) porque el
// modo "grado con todas las secciones" agrupa varias tablas por ese id, mismo
// criterio que FilaMateriaGradoReporte.
export interface FilaHorarioReporte {
  id_grado_seccion: number;
  grado: string;
  seccion: string;
  catedratico: string;
  materia: string;
  dia: string;
  hora_inicio: string;
  hora_fin: string;
}

// idGradoSeccion filtra una sección puntual; si no viene, idGrado (si viene) filtra todo
// el grado; idEmpleado filtra por docente. Los tres son excluyentes en la práctica (los
// arma el service), el repository solo aplica los que reciba.
export interface FiltroHorarioReporte {
  idCiclo: number;
  idGrado?: number;
  idGradoSeccion?: number;
  idEmpleado?: number;
}

export interface HorarioRepository {
  crearHorario(horario: Horario, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerHorariosPorCiclo(idCiclo: number): Promise<Horario[]>;
  obtenerHorarioPorId(id: number): Promise<Horario | null>;
  actualizarHorario(id: number, horario: Horario, infoAutor: InfoAutorBitacora): Promise<void>;
  activarHorario(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  desactivarHorario(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void>;
  existeChoqueHorario(
    idEmpleado: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idCiclo: number,
    idHorarioExcluir?: number,
  ): Promise<ChoqueHorario | null>;
  // Busca un horario activo de la misma sección (cualquier materia o catedrático) que se traslape
  // con el rango dado en ese día. Una sección no puede tener dos clases a la misma hora.
  existeChoqueDeSeccion(
    idGradoSeccion: number,
    dia: string,
    horaInicio: string,
    horaFin: string,
    idHorarioExcluir?: number,
  ): Promise<ChoqueHorario | null>;
  obtenerHorariosParaReporte(filtro: FiltroHorarioReporte): Promise<FilaHorarioReporte[]>;
}
