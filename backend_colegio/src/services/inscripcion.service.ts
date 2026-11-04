import { InscripcionServiceInterface } from './interfaces/inscripcion.service.interface';
import { InscripcionRepository, TrasladoInscripcion } from './repositories/inscripcion.repository';
import { AlumnoRepository } from './repositories/alumno.repository';
import { GradoRepository } from './repositories/grado.repository';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoInscripcionRepository } from './repositories/pagoInscripcion.repository';
import { Inscripcion } from './repositories/domain/inscripcion';
import { GradoSeccion } from './repositories/domain/gradoSeccion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { validarFechaConAtraso } from '../common/utils/validarFechaConAtraso';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  AlumnoInscritoReporte,
  DatosReporteAlumnosInscritos,
  TablaSeccionReporteAlumnos,
} from './interfaces/reportes/reportesAcademicos/reportesInscripciones/alumnosInscritos/datosReporteAlumnosInscritos';

export class InscripcionService implements InscripcionServiceInterface {
  constructor(
    private inscripcionRepository: InscripcionRepository,
    private alumnoRepository: AlumnoRepository,
    private gradoRepository: GradoRepository,
    private gradoSeccionRepository: GradoSeccionRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
    private pagoInscripcionRepository: PagoInscripcionRepository,
  ) {}

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  private async validarGradoSeccionActiva(idGradoSeccion: number): Promise<GradoSeccion> {
    const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(idGradoSeccion);
    if (!gradoSeccion) {
      throw new Error('La sección elegida no existe');
    }
    if (gradoSeccion.estado !== 'activo') {
      throw new Error('Esta sección no está disponible en este ciclo');
    }
    // La capacidad se valida en el repositorio, dentro de la transacción de la inscripción o del
    // traslado, para que dos operaciones simultáneas no ocupen la misma última plaza.
    return gradoSeccion;
  }

  async obtenerInscripciones(): Promise<Inscripcion[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.inscripcionRepository.obtenerInscripcionesPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerGradoPagadoDeAlumno(
    idAlumno: string,
  ): Promise<{ id_grado: number; grado: string; nivel: string } | null> {
    if (!idAlumno) {
      throw new Error('El alumno es requerido');
    }
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoInscripcionRepository.obtenerGradoPagado(idAlumno, cicloActivo.id_ciclo as number);
  }

  async crearInscripcion(
    idAlumno: string,
    idGradoSeccion: number,
    fechaInscripcion: string,
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number> {
    if (!idAlumno || !idGradoSeccion || !fechaInscripcion) {
      throw new Error('Faltan datos para crear la inscripción');
    }
    // Hoy o hasta 3 días atrás; si no es hoy exige el motivo, que queda en la bitácora.
    const motivoDeLaFecha = validarFechaConAtraso(fechaInscripcion, motivoBitacora, 'asignación', 'f');
    const cicloActivo = await this.obtenerCicloActivo();

    const alumno = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumno) {
      throw new ErrorNoEncontrado('Alumno no encontrado');
    }
    if (alumno.estado !== 'activo') {
      throw new Error('El alumno está inactivo, actívalo primero');
    }

    const gradoPagado = await this.pagoInscripcionRepository.obtenerGradoPagado(
      idAlumno,
      cicloActivo.id_ciclo as number,
    );
    if (!gradoPagado) {
      throw new Error('Este alumno no tiene un pago de inscripción registrado para este ciclo. Registra el pago antes de inscribirlo.');
    }

    const gradoSeccion = await this.validarGradoSeccionActiva(idGradoSeccion);
    if (gradoSeccion.id_ciclo !== cicloActivo.id_ciclo) {
      throw new Error('La sección elegida no pertenece al ciclo activo');
    }
    if (gradoSeccion.id_grado !== gradoPagado.id_grado) {
      throw new Error(
        `Este alumno pagó inscripción para ${gradoPagado.grado}; debe inscribirse en una sección de ese grado.`,
      );
    }

    const inscripcionActiva = await this.inscripcionRepository.obtenerInscripcionActivaDeAlumnoEnCiclo(
      idAlumno,
      cicloActivo.id_ciclo as number,
    );
    if (inscripcionActiva) {
      if (inscripcionActiva.id_grado_seccion === idGradoSeccion) {
        throw new ErrorConflicto('Este alumno ya está inscrito en esta sección');
      }
      throw new Error(
        `Este alumno ya está inscrito en ${inscripcionActiva.grado} ${inscripcionActiva.seccion} este ciclo. Usa "Cambiar de sección" para trasladarlo.`,
      );
    }

    return await this.inscripcionRepository.crearOReactivarInscripcion(
      idAlumno,
      idGradoSeccion,
      cicloActivo.id_ciclo as number,
      fechaInscripcion,
      infoAutor,
      motivoDeLaFecha,
    );
  }

  async cambiarSeccion(
    id: number,
    idGradoSeccion: number,
    motivo: string,
    fechaTraslado: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    if (!id || !idGradoSeccion || !fechaTraslado) {
      throw new Error('Faltan datos para cambiar de sección');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo del traslado');
    // El motivo se guarda como observación del traslado (traslados_inscripcion.observacion).
    if (motivoLimpio.length > 255) {
      throw new Error('El motivo del traslado no puede superar los 255 caracteres');
    }
    const inscripcionExistente = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcionExistente) {
      throw new ErrorNoEncontrado('Inscripción no encontrada');
    }
    if (inscripcionExistente.id_grado_seccion === idGradoSeccion) {
      throw new ErrorConflicto('El alumno ya está en esa sección');
    }
    const gradoSeccion = await this.validarGradoSeccionActiva(idGradoSeccion);
    if (gradoSeccion.id_ciclo !== inscripcionExistente.id_ciclo) {
      throw new Error('La nueva sección debe pertenecer al mismo ciclo de la inscripción');
    }
    await this.inscripcionRepository.trasladarInscripcion(id, idGradoSeccion, motivoLimpio, fechaTraslado, infoAutor);
  }

  async activarInscripcion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la inscripción es requerido');
    }
    const inscripcionExistente = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcionExistente) {
      throw new ErrorNoEncontrado('Inscripción no encontrada');
    }
    await this.inscripcionRepository.activarInscripcion(id, infoAutor);
  }

  async desactivarInscripcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la inscripción es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la inscripción');
    const inscripcionExistente = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcionExistente) {
      throw new ErrorNoEncontrado('Inscripción no encontrada');
    }
    await this.inscripcionRepository.desactivarInscripcion(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialTraslados(id: number): Promise<TrasladoInscripcion[]> {
    const inscripcion = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcion) {
      throw new ErrorNoEncontrado('Inscripción no encontrada');
    }
    return await this.inscripcionRepository.obtenerTrasladosDeInscripcion(id);
  }

  async generarDatosReporteAlumnosInscritos(
    idGrado: number,
    idGradoSeccion: number | null,
  ): Promise<DatosReporteAlumnosInscritos> {
    if (!idGrado) {
      throw new Error('El grado es requerido');
    }
    const grado = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!grado) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }

    const cicloActivo = await this.obtenerCicloActivo();

    let nombreSeccionPedida: string | null = null;
    if (idGradoSeccion !== null) {
      const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(idGradoSeccion);
      if (!gradoSeccion) {
        throw new ErrorNoEncontrado('Sección no encontrada');
      }
      if (gradoSeccion.id_grado !== idGrado) {
        throw new Error('La sección no pertenece al grado seleccionado');
      }
      if (gradoSeccion.id_ciclo !== cicloActivo.id_ciclo) {
        throw new Error('La sección no pertenece al ciclo activo');
      }
      nombreSeccionPedida = gradoSeccion.seccion ?? null;
    }

    const filas = await this.inscripcionRepository.obtenerAlumnosInscritosPorGradoYCiclo(
      idGrado,
      cicloActivo.id_ciclo as number,
      idGradoSeccion,
    );

    const porSeccion = new Map<string, AlumnoInscritoReporte[]>();
    for (const fila of filas) {
      if (!porSeccion.has(fila.seccion)) {
        porSeccion.set(fila.seccion, []);
      }
      porSeccion.get(fila.seccion)!.push({
        id_alumno: fila.id_alumno,
        nombreCompleto: `${fila.nombre} ${fila.apellido}`,
        cui: fila.cui,
        fechaNacimiento: fila.fecha_nacimiento,
        genero: fila.genero,
      });
    }

    // Se pidió una sección puntual: aunque no tenga alumnos, igual se muestra su tabla
    // (vacía) en vez de desaparecer del reporte.
    if (nombreSeccionPedida !== null && !porSeccion.has(nombreSeccionPedida)) {
      porSeccion.set(nombreSeccionPedida, []);
    }

    const tablas: TablaSeccionReporteAlumnos[] = Array.from(porSeccion.entries())
      .sort(([seccionA], [seccionB]) => seccionA.localeCompare(seccionB))
      .map(([seccion, alumnos]) => ({ seccion, alumnos }));

    return {
      grado: grado.nombre as string,
      anioCiclo: cicloActivo.anio as number,
      todasLasSecciones: idGradoSeccion === null,
      tablas,
    };
  }
}
