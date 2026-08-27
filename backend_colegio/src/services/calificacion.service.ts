import {
  CalificacionServiceInterface,
  NotaMateriaAlumno,
  NotaDeMateriaPlanilla,
  NotaBoleta,
  UsuarioActual,
  GradoDeUsuario,
  AlumnoDeGrado,
} from './interfaces/calificacion.service.interface';
import { CalificacionRepository } from './repositories/calificacion.repository';
import { InscripcionRepository } from './repositories/inscripcion.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { GradoRepository } from './repositories/grado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { MateriaDeGrado } from './repositories/domain/materiaDeGrado';
import { Inscripcion } from './repositories/domain/inscripcion';
import { TOTAL_BIMESTRES } from '../common/totalBimestres';

const ROL_ADMINISTRADOR = 'ADMINISTRADOR';

export class CalificacionService implements CalificacionServiceInterface {
  constructor(
    private calificacionRepository: CalificacionRepository,
    private inscripcionRepository: InscripcionRepository,
    private seccionRepository: SeccionRepository,
    private gradoRepository: GradoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
    private asignacionDocenteRepository: AsignacionDocenteRepository,
  ) {}

  private validarBimestre(bimestre: number): void {
    if (!Number.isInteger(bimestre) || bimestre < 1 || bimestre > TOTAL_BIMESTRES) {
      throw new Error(`El bimestre debe estar entre 1 y ${TOTAL_BIMESTRES}`);
    }
  }

  private validarNota(nota: number): void {
    if (typeof nota !== 'number' || Number.isNaN(nota) || !Number.isInteger(nota) || nota < 0 || nota > 100) {
      throw new Error('La nota debe ser un número entero entre 0 y 100');
    }
  }

  private async obtenerInscripcionExistente(idInscripcion: number): Promise<Inscripcion> {
    const inscripcion = await this.inscripcionRepository.obtenerInscripcionPorId(idInscripcion);
    if (!inscripcion) {
      throw new Error('Inscripción no encontrada');
    }
    return inscripcion;
  }

  private async obtenerIdGradoDeSeccion(idSeccion: number): Promise<number> {
    const seccion = await this.seccionRepository.obtenerSeccionPorId(idSeccion);
    if (!seccion) {
      throw new Error('Sección no encontrada');
    }
    return seccion.id_grado;
  }

  private async obtenerMateriasActivasDeGrado(idGrado: number): Promise<MateriaDeGrado[]> {
    const materias = await this.gradoRepository.obtenerMateriasDeGrado(idGrado);
    return materias.filter((materia) => materia.estado === 'activo');
  }

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  private async validarAsignacionDocente(
    idMateria: number,
    idGrado: number,
    idSeccion: number,
    usuarioActual: UsuarioActual,
  ): Promise<void> {
    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      return;
    }
    const cicloActivo = await this.obtenerCicloActivo();
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionActivaDeClase(
      idMateria,
      idGrado,
      idSeccion,
      cicloActivo.id_ciclo as number,
    );
    if (!asignacion || asignacion.id_empleado !== usuarioActual.id_empleado) {
      throw new Error('No tienes una asignación activa para dictar esa materia en este grado y sección');
    }
  }

  // Filtra el catálogo de materias del grado a las que el usuario puede tocar: sin
  // restricción para ADMINISTRADOR, o solo las de sus asignaciones activas (grado+
  // sección+materia) para un catedrático — ya sea que se las hayan asignado una por
  // una o mediante "asignar grado completo" (ambas terminan como filas individuales
  // en asignaciones_docente, ver CatedraticoService.asignarGradoCompletoACatedratico).
  private async filtrarMateriasPorUsuario(
    materias: MateriaDeGrado[],
    idGrado: number,
    idSeccion: number,
    usuarioActual: UsuarioActual,
  ): Promise<MateriaDeGrado[]> {
    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      return materias;
    }
    const cicloActivo = await this.obtenerCicloActivo();
    const asignaciones = await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
      usuarioActual.id_empleado,
      cicloActivo.id_ciclo as number,
    );
    const materiasAsignadas = new Set(
      asignaciones
        .filter(
          (asignacion) =>
            asignacion.estado === 'activo' &&
            asignacion.id_grado === idGrado &&
            asignacion.id_seccion === idSeccion,
        )
        .map((asignacion) => asignacion.id_materia),
    );
    return materias.filter((materia) => materiasAsignadas.has(materia.id_materia));
  }

  async obtenerPlanillaAlumnoBimestre(
    idInscripcion: number,
    bimestre: number,
    usuarioActual: UsuarioActual,
  ): Promise<NotaDeMateriaPlanilla[]> {
    if (!idInscripcion) {
      throw new Error('El id de la inscripción es requerido');
    }
    this.validarBimestre(bimestre);
    const inscripcion = await this.obtenerInscripcionExistente(idInscripcion);
    const idGrado = await this.obtenerIdGradoDeSeccion(inscripcion.id_seccion);
    const materiasDelGrado = await this.obtenerMateriasActivasDeGrado(idGrado);
    const materias = await this.filtrarMateriasPorUsuario(
      materiasDelGrado,
      idGrado,
      inscripcion.id_seccion,
      usuarioActual,
    );
    const notas = await this.calificacionRepository.obtenerNotasDeInscripcion(idInscripcion);

    return materias.map((materia) => {
      const notaExistente = notas.find(
        (n) => n.id_materia === materia.id_materia && n.bimestre === bimestre,
      );
      return {
        id_materia: materia.id_materia,
        materia: materia.nombre,
        nota: notaExistente ? notaExistente.nota : null,
      };
    });
  }

  async guardarNotas(
    idInscripcion: number,
    bimestre: number,
    notas: NotaMateriaAlumno[],
    usuarioActual: UsuarioActual,
  ): Promise<void> {
    if (!idInscripcion || !Array.isArray(notas) || notas.length === 0) {
      throw new Error('Faltan datos para guardar las notas');
    }
    this.validarBimestre(bimestre);

    const inscripcion = await this.obtenerInscripcionExistente(idInscripcion);
    if (inscripcion.estado !== 'activo') {
      throw new Error('La inscripción está inactiva');
    }
    const idGrado = await this.obtenerIdGradoDeSeccion(inscripcion.id_seccion);
    const materiasActivas = await this.obtenerMateriasActivasDeGrado(idGrado);

    if (bimestre > 1) {
      const notasExistentes = await this.calificacionRepository.obtenerNotasDeInscripcion(idInscripcion);
      const tieneNotasBimestreAnterior = notasExistentes.some((n) => n.bimestre === bimestre - 1);
      if (!tieneNotasBimestreAnterior) {
        throw new Error(`El bimestre ${bimestre - 1} no tiene notas registradas para este alumno`);
      }
    }

    for (const fila of notas) {
      const materiaValida = materiasActivas.some((materia) => materia.id_materia === fila.id_materia);
      if (!materiaValida) {
        throw new Error('La materia no pertenece al grado del alumno');
      }
      this.validarNota(fila.nota);
      await this.validarAsignacionDocente(fila.id_materia, idGrado, inscripcion.id_seccion, usuarioActual);
    }

    await this.calificacionRepository.guardarNotasEnLote(
      notas.map((fila) => ({
        id_inscripcion: idInscripcion,
        id_materia: fila.id_materia,
        bimestre,
        nota: fila.nota,
      })),
    );
  }

  async obtenerGradosDelUsuario(usuarioActual: UsuarioActual): Promise<GradoDeUsuario[]> {
    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      // Sin restricción: una fila por grado activo, sin sección (ve todas las secciones
      // de ese grado al cargar el listado de alumnos).
      const grados = await this.gradoRepository.obtenerGrados();
      return grados
        .filter((grado) => grado.estado === 'activo')
        .map((grado) => ({
          id_grado: grado.id_grado as number,
          grado: grado.nombre,
          nivel: grado.nivel as string,
        }));
    }

    const cicloActivo = await this.obtenerCicloActivo();
    // asignaciones_docente no trae el nivel educativo (solo une contra grados, no contra
    // nivel_educativo); se resuelve con el catálogo completo de grados en vez de tocar
    // esa consulta compartida con otros módulos (Horarios, Catedráticos).
    const [asignaciones, catalogoGrados] = await Promise.all([
      this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
        usuarioActual.id_empleado,
        cicloActivo.id_ciclo as number,
      ),
      this.gradoRepository.obtenerGrados(),
    ]);
    const nivelPorGrado = new Map(catalogoGrados.map((grado) => [grado.id_grado as number, grado.nivel as string]));

    // Un catedrático puede dar distintas materias en la misma combinación grado+sección,
    // o dar clase en varias secciones de un mismo grado (ej. Primero A y Primero B): se
    // deduplica por (id_grado, id_seccion) para que cada combinación real aparezca una
    // sola vez en el selector.
    const combinaciones = new Map<string, GradoDeUsuario>();
    for (const asignacion of asignaciones) {
      if (asignacion.estado === 'activo') {
        const clave = `${asignacion.id_grado}-${asignacion.id_seccion}`;
        combinaciones.set(clave, {
          id_grado: asignacion.id_grado,
          grado: asignacion.grado as string,
          nivel: nivelPorGrado.get(asignacion.id_grado) ?? '',
          id_seccion: asignacion.id_seccion,
          seccion: asignacion.seccion as string,
        });
      }
    }
    return Array.from(combinaciones.values());
  }

  async obtenerAlumnosDeGrado(
    idGrado: number,
    usuarioActual: UsuarioActual,
    idSeccion?: number | null,
  ): Promise<AlumnoDeGrado[]> {
    const cicloActivo = await this.obtenerCicloActivo();

    if (usuarioActual.rol !== ROL_ADMINISTRADOR) {
      if (!idSeccion) {
        throw new Error('Debes indicar la sección');
      }
      const asignaciones = await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
        usuarioActual.id_empleado,
        cicloActivo.id_ciclo as number,
      );
      const tieneAcceso = asignaciones.some(
        (asignacion) =>
          asignacion.estado === 'activo' &&
          asignacion.id_grado === idGrado &&
          asignacion.id_seccion === idSeccion,
      );
      if (!tieneAcceso) {
        throw new Error('No tienes una asignación activa en esa sección');
      }
      const inscripciones = await this.inscripcionRepository.obtenerInscripcionesActivasPorSeccionYCiclo(
        idSeccion,
        cicloActivo.id_ciclo as number,
      );
      return inscripciones.map((inscripcion) => ({
        id_inscripcion: inscripcion.id_inscripcion as number,
        alumno: inscripcion.alumno as string,
        seccion: inscripcion.seccion as string,
      }));
    }

    // ADMINISTRADOR: sin restricción. Si se especifica sección, se acota a esa sección;
    // si no, trae todas las secciones del grado.
    const inscripciones = idSeccion
      ? await this.inscripcionRepository.obtenerInscripcionesActivasPorSeccionYCiclo(
          idSeccion,
          cicloActivo.id_ciclo as number,
        )
      : await this.inscripcionRepository.obtenerInscripcionesActivasPorGradoYCiclo(
          idGrado,
          cicloActivo.id_ciclo as number,
        );
    return inscripciones.map((inscripcion) => ({
      id_inscripcion: inscripcion.id_inscripcion as number,
      alumno: inscripcion.alumno as string,
      seccion: inscripcion.seccion as string,
    }));
  }

  async obtenerBoletaDeInscripcion(idInscripcion: number): Promise<NotaBoleta[]> {
    if (!idInscripcion) {
      throw new Error('El id de la inscripción es requerido');
    }
    const inscripcion = await this.obtenerInscripcionExistente(idInscripcion);
    const idGrado = await this.obtenerIdGradoDeSeccion(inscripcion.id_seccion);
    const materias = await this.obtenerMateriasActivasDeGrado(idGrado);
    const notas = await this.calificacionRepository.obtenerNotasDeInscripcion(idInscripcion);

    const boleta: NotaBoleta[] = [];
    for (const materia of materias) {
      for (let bimestre = 1; bimestre <= TOTAL_BIMESTRES; bimestre++) {
        const notaExistente = notas.find(
          (n) => n.id_materia === materia.id_materia && n.bimestre === bimestre,
        );
        boleta.push({
          id_materia: materia.id_materia,
          materia: materia.nombre,
          bimestre,
          nota: notaExistente ? notaExistente.nota : null,
        });
      }
    }
    return boleta;
  }
}
