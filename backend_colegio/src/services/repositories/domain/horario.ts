export type DiaSemana = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes';

export interface Horario {
  id_horario?: number;
  id_asignacion: number;
  dia: DiaSemana;
  hora_inicio: string;
  hora_fin: string;
  estado?: 'activo' | 'inactivo';
  catedratico?: string;
  materia?: string;
  grado?: string;
  nivel?: string;
  seccion?: string;
}
