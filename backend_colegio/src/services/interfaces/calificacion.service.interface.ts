export interface NotaMateriaAlumno {
  id_materia: number;
  nota: number;
}

export interface NotaDeMateriaPlanilla {
  id_materia: number;
  materia: string;
  nota: number | null;
}

export interface NotaBoleta {
  id_materia: number;
  materia: string;
  bimestre: number;
  nota: number | null;
}

export interface UsuarioActual {
  id_empleado: number;
  rol: string | null;
}

export interface CalificacionServiceInterface {
  obtenerPlanillaAlumnoBimestre(
    idInscripcion: number,
    bimestre: number,
  ): Promise<NotaDeMateriaPlanilla[]>;
  guardarNotas(
    idInscripcion: number,
    bimestre: number,
    notas: NotaMateriaAlumno[],
    usuarioActual: UsuarioActual,
  ): Promise<void>;
  obtenerBoletaDeInscripcion(idInscripcion: number): Promise<NotaBoleta[]>;
}
