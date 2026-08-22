import { InscripcionServiceInterface } from './interfaces/inscripcion.service.interface';
import { InscripcionRepository, TrasladoInscripcion } from './repositories/inscripcion.repository';
import { AlumnoRepository } from './repositories/alumno.repository';
import { SeccionRepository } from './repositories/seccion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoInscripcionRepository } from './repositories/pagoInscripcion.repository';
import { Inscripcion } from './repositories/domain/inscripcion';

export class InscripcionService implements InscripcionServiceInterface {
  constructor(
    private inscripcionRepository: InscripcionRepository,
    private alumnoRepository: AlumnoRepository,
    private seccionRepository: SeccionRepository,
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

  private async validarSeccionActiva(idSeccion: number) {
    const seccion = await this.seccionRepository.obtenerSeccionPorId(idSeccion);
    if (!seccion) {
      throw new Error('Sección no encontrada');
    }
    if (seccion.estado !== 'activo') {
      throw new Error('La sección está inactiva');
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

    await this.validarSeccionActiva(idSeccion);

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
    await this.validarSeccionActiva(idSeccion);
    if (inscripcionExistente.id_seccion === idSeccion) {
      throw new Error('El alumno ya está en esa sección');
    }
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
}
