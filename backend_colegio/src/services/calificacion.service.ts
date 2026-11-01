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
import { GradoRepository } from './repositories/grado.repository';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { AsignacionDocenteRepository } from './repositories/asignacionDocente.repository';
import { MateriaDeGrado } from './repositories/domain/materiaDeGrado';
import { Inscripcion } from './repositories/domain/inscripcion';
import { Calificacion } from './repositories/domain/calificacion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { TOTAL_BIMESTRES } from '../common/utils/totalBimestres';
import { capitalizarTexto } from '../common/utils/capitalizarTexto';
import { DatosReporteBoletaAlumno } from './interfaces/reportes/reportesAcademicos/reportesCalificaciones/boletaAlumno/datosReporteBoletaAlumno';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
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
    private gradoRepository: GradoRepository,
    private gradoSeccionRepository: GradoSeccionRepository,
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
      throw new ErrorNoEncontrado('Inscripción no encontrada');
    }
    return inscripcion;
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
    idGradoSeccion: number,
    usuarioActual: UsuarioActual,
  ): Promise<void> {
    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      return;
    }
    const asignacion = await this.asignacionDocenteRepository.obtenerAsignacionActivaDeClase(
      idMateria,
      idGradoSeccion,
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
    idGradoSeccion: number,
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
        .filter((asignacion) => asignacion.estado === 'activo' && asignacion.id_grado_seccion === idGradoSeccion)
        .map((asignacion) => asignacion.id_materia),
    );
    return materias.filter((materia) => materiasAsignadas.has(materia.id_materia));
  }

  // Mismo chequeo de acceso que usan varios métodos de abajo (un catedrático solo puede
  // tocar una sección donde tiene una asignación activa este ciclo); id_grado_seccion ya
  // implica el ciclo, así que basta una sola comparación.
  private async validarAccesoSeccion(idGradoSeccion: number, usuarioActual: UsuarioActual): Promise<void> {
    if (usuarioActual.rol === ROL_ADMINISTRADOR) {
      return;
    }
    const cicloActivo = await this.obtenerCicloActivo();
    const asignaciones = await this.asignacionDocenteRepository.obtenerAsignacionesDeEmpleado(
      usuarioActual.id_empleado,
      cicloActivo.id_ciclo as number,
    );
    const tieneAcceso = asignaciones.some(
      (asignacion) => asignacion.estado === 'activo' && asignacion.id_grado_seccion === idGradoSeccion,
    );
    if (!tieneAcceso) {
      throw new Error('No tienes una asignación activa en esa sección');
    }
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
    const materiasDelGrado = await this.obtenerMateriasActivasDeGrado(inscripcion.id_grado as number);
    const materias = await this.filtrarMateriasPorUsuario(
      materiasDelGrado,
      inscripcion.id_grado_seccion,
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
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    if (!idInscripcion || !Array.isArray(notas) || notas.length === 0) {
      throw new Error('Faltan datos para guardar las notas');
    }
    this.validarBimestre(bimestre);

    const inscripcion = await this.obtenerInscripcionExistente(idInscripcion);
    if (inscripcion.estado !== 'activo') {
      throw new Error('La inscripción está inactiva');
    }
    const materiasActivas = await this.obtenerMateriasActivasDeGrado(inscripcion.id_grado as number);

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
      await this.validarAsignacionDocente(fila.id_materia, inscripcion.id_grado_seccion, usuarioActual);
    }

    await this.calificacionRepository.guardarNotasEnLote(
      notas.map((fila) => {
        const materia = materiasActivas.find((m) => m.id_materia === fila.id_materia);
        return {
          id_inscripcion: idInscripcion,
          id_materia: fila.id_materia,
          bimestre,
          nota: fila.nota,
          motivo: fila.motivo?.trim() || null,
          descripcion_resumen: this.armarDescripcionDeNota(
            inscripcion.alumno as string,
            materia?.nombre ?? '',
            inscripcion.grado as string,
            inscripcion.seccion as string,
            bimestre,
          ),
        };
      }),
      infoAutor,
    );
  }

  // Texto que se guarda en bitacora.descripcion_resumen, por ejemplo:
  // "Juan Pérez - Matemáticas - Primero A - Bimestre 2"
  private armarDescripcionDeNota(
    nombreAlumno: string,
    nombreMateria: string,
    nombreGrado: string,
    nombreSeccion: string,
    bimestre: number,
  ): string {
    return `${nombreAlumno} - ${capitalizarTexto(nombreMateria)} - ${nombreGrado} ${nombreSeccion} - Bimestre ${bimestre}`;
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

    // Un catedrático puede dar distintas materias en la misma combinación grado+sección:
    // id_grado_seccion ya es único por combinación, así que sirve directo como clave de
    // dedup (antes se armaba una clave compuesta a mano con grado+sección).
    const combinaciones = new Map<number, GradoDeUsuario>();
    for (const asignacion of asignaciones) {
      if (asignacion.estado === 'activo') {
        combinaciones.set(asignacion.id_grado_seccion, {
          id_grado: asignacion.id_grado as number,
          grado: asignacion.grado as string,
          nivel: nivelPorGrado.get(asignacion.id_grado as number) ?? '',
          id_grado_seccion: asignacion.id_grado_seccion,
          seccion: asignacion.seccion as string,
        });
      }
    }
    return Array.from(combinaciones.values());
  }

  async obtenerAlumnosDeGrado(
    idGrado: number,
    usuarioActual: UsuarioActual,
    idGradoSeccion?: number | null,
  ): Promise<AlumnoDeGrado[]> {
    const cicloActivo = await this.obtenerCicloActivo();

    if (usuarioActual.rol !== ROL_ADMINISTRADOR) {
      if (!idGradoSeccion) {
        throw new Error('Debes indicar la sección');
      }
      await this.validarAccesoSeccion(idGradoSeccion, usuarioActual);
      const inscripciones = await this.inscripcionRepository.obtenerInscripcionesActivasPorGradoSeccion(
        idGradoSeccion,
      );
      return inscripciones.map((inscripcion) => ({
        id_inscripcion: inscripcion.id_inscripcion as number,
        alumno: inscripcion.alumno as string,
        seccion: inscripcion.seccion as string,
      }));
    }

    // ADMINISTRADOR: sin restricción. Si se especifica sección, se acota a esa sección;
    // si no, trae todas las secciones del grado.
    const inscripciones = idGradoSeccion
      ? await this.inscripcionRepository.obtenerInscripcionesActivasPorGradoSeccion(idGradoSeccion)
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
    const materias = await this.obtenerMateriasActivasDeGrado(inscripcion.id_grado as number);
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
      asignaciones.filter((asignacion) => asignacion.estado === 'activo').map((asignacion) => asignacion.id_grado_seccion),
    );

    const inscripcionesPorSeccion = await Promise.all(
      Array.from(seccionesConAcceso).map((idGradoSeccion) =>
        this.inscripcionRepository.obtenerInscripcionesActivasPorGradoSeccion(idGradoSeccion),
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
  async obtenerBimestresDisponiblesDeGrado(idGradoSeccion: number, usuarioActual: UsuarioActual): Promise<number[]> {
    await this.validarAccesoSeccion(idGradoSeccion, usuarioActual);
    const inscripciones = await this.inscripcionRepository.obtenerInscripcionesActivasPorGradoSeccion(idGradoSeccion);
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
    idGradoSeccion: number,
    bimestre: number | null,
    usuarioActual: UsuarioActual,
  ): Promise<DatosReporteCalificacionesGrado> {
    await this.validarAccesoSeccion(idGradoSeccion, usuarioActual);
    if (bimestre !== null) {
      this.validarBimestre(bimestre);
    }

    const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(idGradoSeccion);
    if (!gradoSeccion) {
      throw new ErrorNoEncontrado('Sección no encontrada');
    }

    const materiasDelGrado = await this.obtenerMateriasActivasDeGrado(gradoSeccion.id_grado);
    const materias = await this.filtrarMateriasPorUsuario(materiasDelGrado, idGradoSeccion, usuarioActual);
    if (materias.length === 0) {
      throw new Error('No tienes materias asignadas en esta sección');
    }

    const inscripciones = await this.inscripcionRepository.obtenerInscripcionesActivasPorGradoSeccion(idGradoSeccion);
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
