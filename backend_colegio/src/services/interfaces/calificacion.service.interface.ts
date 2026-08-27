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

// Para ADMINISTRADOR, una fila por grado activo (id_seccion/seccion ausentes: sin
// restricción, ve todas las secciones del grado). Para un catedrático, una fila por
// cada combinación grado+sección donde tiene una asignación activa este ciclo (puede
// dar clase en una sección de un grado y no en otra del mismo grado). `nivel` viene
// siempre (nivel_educativo del grado), porque el nombre del grado no es único por sí
// solo (ej. "Primero" existe tanto en Primaria como en Básico).
export interface GradoDeUsuario {
  id_grado: number;
  grado: string;
  nivel: string;
  id_seccion?: number;
  seccion?: string;
}

export interface AlumnoDeGrado {
  id_inscripcion: number;
  alumno: string;
  seccion: string;
}

export interface CalificacionServiceInterface {
  obtenerPlanillaAlumnoBimestre(
    idInscripcion: number,
    bimestre: number,
    usuarioActual: UsuarioActual,
  ): Promise<NotaDeMateriaPlanilla[]>;
  guardarNotas(
    idInscripcion: number,
    bimestre: number,
    notas: NotaMateriaAlumno[],
    usuarioActual: UsuarioActual,
  ): Promise<void>;
  obtenerBoletaDeInscripcion(idInscripcion: number): Promise<NotaBoleta[]>;
  obtenerGradosDelUsuario(usuarioActual: UsuarioActual): Promise<GradoDeUsuario[]>;
  obtenerAlumnosDeGrado(
    idGrado: number,
    usuarioActual: UsuarioActual,
    idSeccion?: number | null,
  ): Promise<AlumnoDeGrado[]>;
}
