import { InscripcionServiceInterface } from './interfaces/inscripcion.service.interface';
import { InscripcionRepository, TrasladoInscripcion } from './repositories/inscripcion.repository';
import { AlumnoRepository } from './repositories/alumno.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { GradoRepository } from './repositories/grado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoInscripcionRepository } from './repositories/pagoInscripcion.repository';
import { Inscripcion } from './repositories/domain/inscripcion';
import {
  AlumnoInscritoReporte,
  DatosReporteAlumnosInscritos,
  TablaSeccionReporteAlumnos,
} from './interfaces/reportes/reportesAcademicos/reportesInscripciones/alumnosInscritos/datosReporteAlumnosInscritos';

export class InscripcionService implements InscripcionServiceInterface {
  constructor(
    private inscripcionRepository: InscripcionRepository,
    private alumnoRepository: AlumnoRepository,
    private seccionRepository: SeccionRepository,
    private gradoRepository: GradoRepository,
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

  private async validarSeccionActiva(idSeccion: number, idCiclo: number) {
    const seccion = await this.seccionRepository.obtenerSeccionPorId(idSeccion);
    if (!seccion) {
      throw new Error('Sección no encontrada');
    }
    if (seccion.estado !== 'activo') {
      throw new Error('La sección está inactiva');
    }
    const inscritos = await this.inscripcionRepository.obtenerInscripcionesActivasPorSeccionYCiclo(
      idSeccion,
      idCiclo,
    );
    if (inscritos.length >= seccion.capacidad) {
      throw new Error(
        `La sección ${seccion.nombre} ya alcanzó su capacidad máxima (${seccion.capacidad} alumnos)`,
      );
    }
    return seccion;
  }

  async obtenerInscripciones(): Promise<Inscripcion[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.inscripcionRepository.obtenerInscripcionesPorCiclo(cicloActivo.id_ciclo as number);
  }

  async crearInscripcion(idAlumno: string, idSeccion: number, fechaInscripcion: string): Promise<number> {
    if (!idAlumno || !idSeccion || !fechaInscripcion) {
      throw new Error('Faltan datos para crear la inscripción');
    }
    const cicloActivo = await this.obtenerCicloActivo();

    const alumno = await this.alumnoRepository.obtenerAlumnoPorId(idAlumno);
    if (!alumno) {
      throw new Error('Alumno no encontrado');
    }
    if (alumno.estado !== 'activo') {
      throw new Error('El alumno está inactivo, actívalo primero');
    }

    const tienePago = await this.pagoInscripcionRepository.existePagoActivoParaAlumnoYCiclo(
      idAlumno,
      cicloActivo.id_ciclo as number,
    );
    if (!tienePago) {
      throw new Error('Este alumno no tiene un pago de inscripción registrado para este ciclo. Registra el pago antes de inscribirlo.');
    }

    await this.validarSeccionActiva(idSeccion, cicloActivo.id_ciclo as number);

    const inscripcionActiva = await this.inscripcionRepository.obtenerInscripcionActivaDeAlumnoEnCiclo(
      idAlumno,
      cicloActivo.id_ciclo as number,
    );
    if (inscripcionActiva) {
      if (inscripcionActiva.id_seccion === idSeccion) {
        throw new Error('Este alumno ya está inscrito en esta sección');
      }
      throw new Error(
        `Este alumno ya está inscrito en ${inscripcionActiva.grado} ${inscripcionActiva.seccion} este ciclo. Usa "Cambiar de sección" para trasladarlo.`,
      );
    }

    return await this.inscripcionRepository.crearOReactivarInscripcion(
      idAlumno,
      idSeccion,
      cicloActivo.id_ciclo as number,
      fechaInscripcion,
    );
  }

  async cambiarSeccion(
    id: number,
    idSeccion: number,
    observacion: string | null,
    fechaTraslado: string,
  ): Promise<void> {
    if (!id || !idSeccion || !fechaTraslado) {
      throw new Error('Faltan datos para cambiar de sección');
    }
    const inscripcionExistente = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcionExistente) {
      throw new Error('Inscripción no encontrada');
    }
    if (inscripcionExistente.id_seccion === idSeccion) {
      throw new Error('El alumno ya está en esa sección');
    }
    await this.validarSeccionActiva(idSeccion, inscripcionExistente.id_ciclo as number);
    const idSeccionOrigen = inscripcionExistente.id_seccion;
    await this.inscripcionRepository.actualizarSeccion(id, idSeccion);
    await this.inscripcionRepository.registrarTraslado(
      id,
      idSeccionOrigen,
      idSeccion,
      observacion || null,
      fechaTraslado,
    );
  }

  async activarInscripcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la inscripción es requerido');
    }
    const inscripcionExistente = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcionExistente) {
      throw new Error('Inscripción no encontrada');
    }
    await this.inscripcionRepository.activarInscripcion(id);
  }

  async desactivarInscripcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la inscripción es requerido');
    }
    const inscripcionExistente = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcionExistente) {
      throw new Error('Inscripción no encontrada');
    }
    await this.inscripcionRepository.desactivarInscripcion(id);
  }

  async obtenerHistorialTraslados(id: number): Promise<TrasladoInscripcion[]> {
    const inscripcion = await this.inscripcionRepository.obtenerInscripcionPorId(id);
    if (!inscripcion) {
      throw new Error('Inscripción no encontrada');
    }
    return await this.inscripcionRepository.obtenerTrasladosDeInscripcion(id);
  }

  async generarDatosReporteAlumnosInscritos(
    idGrado: number,
    idSeccion: number | null,
  ): Promise<DatosReporteAlumnosInscritos> {
    if (!idGrado) {
      throw new Error('El grado es requerido');
    }
    const grado = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!grado) {
      throw new Error('Grado no encontrado');
    }

    let nombreSeccionPedida: string | null = null;
    if (idSeccion !== null) {
      const seccion = await this.seccionRepository.obtenerSeccionPorId(idSeccion);
      if (!seccion) {
        throw new Error('Sección no encontrada');
      }
      if (seccion.id_grado !== idGrado) {
        throw new Error('La sección no pertenece al grado seleccionado');
      }
      nombreSeccionPedida = seccion.nombre;
    }

    const cicloActivo = await this.obtenerCicloActivo();
    const filas = await this.inscripcionRepository.obtenerAlumnosInscritosPorGradoYCiclo(
      idGrado,
      cicloActivo.id_ciclo as number,
      idSeccion,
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
      todasLasSecciones: idSeccion === null,
      tablas,
    };
  }
}
