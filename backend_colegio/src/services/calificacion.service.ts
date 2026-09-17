import {
  CalificacionServiceInterface,
  NotaMateriaAlumno,
  NotaDeMateriaPlanilla,
  NotaBoleta,
  UsuarioActual,
  GradoDeUsuario,
  AlumnoDeGrado,
  AlumnoCatalogoReporte,
} from './interfaces/calificacion.service.interface';
import { CalificacionRepository } from './repositories/calificacion.repository';
import { InscripcionRepository } from './repositories/inscripcion.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { GradoRepository } from './repositories/grado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { MateriaDeGrado } from './repositories/domain/materiaDeGrado';
import { Inscripcion } from './repositories/domain/inscripcion';
import { Calificacion } from './repositories/domain/calificacion';
import { TOTAL_BIMESTRES } from '../common/totalBimestres';
import { DatosReporteBoletaAlumno } from './interfaces/reportes/reportesAcademicos/reportesCalificaciones/boletaAlumno/datosReporteBoletaAlumno';
import {
  AlumnoReporteGrado,
  DatosReporteCalificacionesGrado,
  TablaBimestreReporteGrado,
} from './interfaces/reportes/reportesAcademicos/reportesCalificaciones/calificacionesGrado/datosReporteCalificacionesGrado';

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

  // Catálogo del buscador flotante del reporte "por estudiante": para ADMINISTRADOR, todos
  // los inscritos activos del ciclo activo; para un catedrático, solo los de las secciones
  // donde tiene una asignación activa (puede repetirse la misma sección para varias
  // materias, por eso se deduplica por id_inscripcion).
  async obtenerCatalogoAlumnosParaReporte(usuarioActual: UsuarioActual): Promise<AlumnoCatalogoReporte[]> {
    const cicloActivo = await this.obtenerCicloActivo();

    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      const inscripciones = await this.inscripcionRepository.obtenerInscripcionesPorCiclo(
        cicloActivo.id_ciclo as number,
      );
      return inscripciones
        .filter((inscripcion) => inscripcion.estado === 'activo')
        .map((inscripcion) => ({
          id_inscripcion: inscripcion.id_inscripcion as number,
          alumno: inscripcion.alumno as string,
          grado: inscripcion.grado as string,
          seccion: inscripcion.seccion as string,
        }));
    }

    const asignaciones = await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
      usuarioActual.id_empleado,
      cicloActivo.id_ciclo as number,
    );
    const seccionesConAcceso = new Set(
      asignaciones.filter((asignacion) => asignacion.estado === 'activo').map((asignacion) => asignacion.id_seccion),
    );

    const inscripcionesPorSeccion = await Promise.all(
      Array.from(seccionesConAcceso).map((idSeccion) =>
        this.inscripcionRepository.obtenerInscripcionesActivasPorSeccionYCiclo(idSeccion, cicloActivo.id_ciclo as number),
      ),
    );

    const vistos = new Map<number, AlumnoCatalogoReporte>();
    for (const inscripciones of inscripcionesPorSeccion) {
      for (const inscripcion of inscripciones) {
        vistos.set(inscripcion.id_inscripcion as number, {
          id_inscripcion: inscripcion.id_inscripcion as number,
          alumno: inscripcion.alumno as string,
          grado: inscripcion.grado as string,
          seccion: inscripcion.seccion as string,
        });
      }
    }
    return Array.from(vistos.values());
  }

  async generarDatosReporteBoletaAlumno(idInscripcion: number): Promise<DatosReporteBoletaAlumno> {
    const inscripcion = await this.obtenerInscripcionExistente(idInscripcion);
    const filas = await this.obtenerBoletaDeInscripcion(idInscripcion);
    return {
      alumno: inscripcion.alumno as string,
      grado: inscripcion.grado as string,
      seccion: inscripcion.seccion as string,
      anioCiclo: inscripcion.anio_ciclo as number,
      filas,
    };
  }

  // Mismo chequeo de acceso que obtenerAlumnosDeGrado (un catedrático solo puede pedir el
  // reporte de una sección donde tiene una asignación activa este ciclo), separado a un
  // helper propio porque acá no depende de traer antes el listado de alumnos.
  private async validarAccesoSeccion(idGrado: number, idSeccion: number, usuarioActual: UsuarioActual): Promise<void> {
    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      return;
    }
    const cicloActivo = await this.obtenerCicloActivo();
    const asignaciones = await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
      usuarioActual.id_empleado,
      cicloActivo.id_ciclo as number,
    );
    const tieneAcceso = asignaciones.some(
      (asignacion) =>
        asignacion.estado === 'activo' && asignacion.id_grado === idGrado && asignacion.id_seccion === idSeccion,
    );
    if (!tieneAcceso) {
      throw new Error('No tienes una asignación activa en esa sección');
    }
  }

  private async obtenerNotasDeInscripciones(idsInscripcion: number[]): Promise<Map<number, Calificacion[]>> {
    const resultados = await Promise.all(
      idsInscripcion.map((idInscripcion) => this.calificacionRepository.obtenerNotasDeInscripcion(idInscripcion)),
    );
    const mapa = new Map<number, Calificacion[]>();
    idsInscripcion.forEach((idInscripcion, indice) => mapa.set(idInscripcion, resultados[indice] as Calificacion[]));
    return mapa;
  }

  // Bimestres que ya tienen al menos una nota registrada en la sección: el modal del
  // reporte "por grado" solo ofrece elegir entre esos (más la opción "todos"), en vez de
  // mostrar los TOTAL_BIMESTRES completos aunque la sección apenas lleve el primero.
  async obtenerBimestresDisponiblesDeGrado(
    idGrado: number,
    idSeccion: number,
    usuarioActual: UsuarioActual,
  ): Promise<number[]> {
    await this.validarAccesoSeccion(idGrado, idSeccion, usuarioActual);
    const cicloActivo = await this.obtenerCicloActivo();
    const inscripciones = await this.inscripcionRepository.obtenerInscripcionesActivasPorSeccionYCiclo(
      idSeccion,
      cicloActivo.id_ciclo as number,
    );
    const notasPorInscripcion = await this.obtenerNotasDeInscripciones(
      inscripciones.map((inscripcion) => inscripcion.id_inscripcion as number),
    );
    const bimestres = new Set<number>();
    for (const notas of notasPorInscripcion.values()) {
      for (const nota of notas) {
        bimestres.add(nota.bimestre);
      }
    }
    return Array.from(bimestres).sort((a, b) => a - b);
  }

  // bimestre === null pide "todos": cada materia se resume con el promedio de las notas
  // que el alumno ya tenga en esa materia (ignora los bimestres sin registrar, igual que
  // obtenerBoletaDeInscripcion/BoletaAlumno.vue). Un bimestre específico muestra la nota
  // cruda de ese bimestre en vez de un promedio.
  async generarDatosReporteCalificacionesGrado(
    idGrado: number,
    idSeccion: number,
    bimestre: number | null,
    usuarioActual: UsuarioActual,
  ): Promise<DatosReporteCalificacionesGrado> {
    await this.validarAccesoSeccion(idGrado, idSeccion, usuarioActual);
    if (bimestre !== null) {
      this.validarBimestre(bimestre);
    }

    const materiasDelGrado = await this.obtenerMateriasActivasDeGrado(idGrado);
    const materias = await this.filtrarMateriasPorUsuario(materiasDelGrado, idGrado, idSeccion, usuarioActual);
    if (materias.length === 0) {
      throw new Error('No tienes materias asignadas en esta sección');
    }

    const cicloActivo = await this.obtenerCicloActivo();
    const inscripciones = await this.inscripcionRepository.obtenerInscripcionesActivasPorSeccionYCiclo(
      idSeccion,
      cicloActivo.id_ciclo as number,
    );
    if (inscripciones.length === 0) {
      throw new Error('Esta sección no tiene alumnos inscritos');
    }

    const notasPorInscripcion = await this.obtenerNotasDeInscripciones(
      inscripciones.map((inscripcion) => inscripcion.id_inscripcion as number),
    );
    const idsMateria = new Set(materias.map((materia) => materia.id_materia));

    // Arma una tabla para UN bimestre concreto: la nota cruda de cada materia en ese
    // bimestre (nunca un promedio entre bimestres) y el promedio de esas notas por fila.
    const construirTabla = (bimestreTabla: number): TablaBimestreReporteGrado => {
      const alumnos: AlumnoReporteGrado[] = inscripciones.map((inscripcion) => {
        const notas = notasPorInscripcion.get(inscripcion.id_inscripcion as number) ?? [];
        const valoresPorMateria: Record<number, number | null> = {};

        for (const materia of materias) {
          const nota = notas.find((n) => n.id_materia === materia.id_materia && n.bimestre === bimestreTabla);
          valoresPorMateria[materia.id_materia] = nota ? nota.nota : null;
        }

        const valoresRegistrados = Object.values(valoresPorMateria).filter(
          (valor): valor is number => valor !== null,
        );
        const promedioGeneral =
          valoresRegistrados.length > 0
            ? Math.round((valoresRegistrados.reduce((suma, valor) => suma + valor, 0) / valoresRegistrados.length) * 100) /
              100
            : null;

        return { alumno: inscripcion.alumno as string, valoresPorMateria, promedioGeneral };
      });
      return { bimestre: bimestreTabla, alumnos };
    };

    let tablas: TablaBimestreReporteGrado[];
    if (bimestre !== null) {
      tablas = [construirTabla(bimestre)];
    } else {
      // "Todos": una tabla por cada bimestre que ya tenga al menos una nota registrada de
      // alguna materia visible para este usuario, en cualquier alumno de la sección — así
      // no se imprime una tabla en blanco para un bimestre que nadie ha llenado todavía.
      const bimestresConDatos = new Set<number>();
      for (const notas of notasPorInscripcion.values()) {
        for (const nota of notas) {
          if (idsMateria.has(nota.id_materia)) {
            bimestresConDatos.add(nota.bimestre);
          }
        }
      }
      tablas = Array.from(bimestresConDatos)
        .sort((a, b) => a - b)
        .map((bimestreConDatos) => construirTabla(bimestreConDatos));
    }

    const primeraInscripcion = inscripciones[0] as Inscripcion;
    return {
      grado: primeraInscripcion.grado as string,
      seccion: primeraInscripcion.seccion as string,
      anioCiclo: primeraInscripcion.anio_ciclo as number,
      materias: materias.map((materia) => ({ id_materia: materia.id_materia, materia: materia.nombre })),
      tablas,
    };
  }
}
