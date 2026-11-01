import {
  PagoInscripcionServiceInterface,
  LineaPagoInscripcion,
} from './interfaces/pagoInscripcion.service.interface';
import { DatosReportePagosInscripcion } from './interfaces/reportes/reportesFinancieros/reportesPagoInscripcion/ingresoInscripcion/datosReportePagosInscripcion';
import { PagoInscripcionRepository } from './repositories/pagoInscripcion.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoInscripcion, PagoInscripcionConDetalle } from './repositories/domain/pagoInscripcion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarMotivoAnulacion } from '../common/utils/validarMotivoAnulacion';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class PagoInscripcionService implements PagoInscripcionServiceInterface {
  constructor(
    private pagoInscripcionRepository: PagoInscripcionRepository,
    private encargadoRepository: EncargadoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  async crearPago(
    idEncargado: number,
    idCiclo: number,
    numeroComprobante: string,
    fecha: string,
    detalle: LineaPagoInscripcion[],
    infoAutor: InfoAutorBitacora,
  ): Promise<number> {
    if (!idEncargado) throw new Error('El encargado es requerido');
    if (!idCiclo) throw new Error('El ciclo escolar es requerido');
    if (!numeroComprobante || !/^[0-9]{1,10}$/.test(numeroComprobante)) {
      throw new Error('El número de comprobante es requerido y debe ser numérico (máximo 10 dígitos)');
    }
    if (!fecha) throw new Error('La fecha del pago es requerida');
    if (!Array.isArray(detalle) || detalle.length === 0) throw new Error('Debe incluir al menos una línea de detalle');

    const encargado = await this.encargadoRepository.obtenerEncargadoPorId(idEncargado);
    if (!encargado) throw new ErrorNoEncontrado('Encargado no encontrado');

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) throw new ErrorNoEncontrado('Ciclo escolar no encontrado');

    for (const linea of detalle) {
      if (!linea.id_alumno || !linea.id_grado) throw new Error('Cada línea debe indicar el alumno y el grado');
      if (linea.descuento_adicional !== undefined && linea.descuento_adicional !== null) {
        if (Number(linea.descuento_adicional) < 0) {
          throw new Error('El descuento adicional no puede ser negativo');
        }
        if (Number(linea.descuento_adicional) > 0 && !linea.motivo_descuento?.trim()) {
          throw new Error(`Debes indicar el motivo del descuento adicional para el alumno ${linea.id_alumno}`);
        }
      }
    }

    // Verifica que cada alumno del detalle realmente pertenezca a ese encargado
    const alumnosDelEncargado = await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
    for (const linea of detalle) {
      const perteneceAlEncargado = alumnosDelEncargado.some((alumno) => alumno.id_alumno === linea.id_alumno);
      if (!perteneceAlEncargado) throw new Error(`El alumno ${linea.id_alumno} no pertenece al encargado indicado`);
    }

    // Evita líneas duplicadas (mismo alumno) dentro del mismo pago
    const alumnosVistos = new Set<string>();
    for (const linea of detalle) {
      if (alumnosVistos.has(linea.id_alumno)) throw new Error(`El alumno ${linea.id_alumno} está duplicado en este pago`);
      alumnosVistos.add(linea.id_alumno);
    }

    const comprobanteYaUsado = await this.pagoInscripcionRepository.existeComprobanteEnCiclo(numeroComprobante, idCiclo);
    if (comprobanteYaUsado) {
      throw new ErrorConflicto(`El número de comprobante ${numeroComprobante} ya fue utilizado en este ciclo escolar`);
    }

    // Evita doble pago de inscripción: mismo alumno con un pago activo ya registrado para este ciclo
    for (const linea of detalle) {
      const yaPago = await this.pagoInscripcionRepository.existePagoActivoParaAlumnoYCiclo(linea.id_alumno, idCiclo);
      if (yaPago) {
        throw new ErrorConflicto(`El alumno ${linea.id_alumno} ya tiene un pago de inscripción activo para este ciclo`);
      }
    }

    return await this.pagoInscripcionRepository.crearPagoConDetalle(
      { id_encargado: idEncargado, id_ciclo: idCiclo, numero_comprobante: numeroComprobante, fecha } as PagoInscripcion,
      detalle.map((linea) => ({
        id_alumno: linea.id_alumno,
        id_grado: linea.id_grado,
        descuento_adicional: Number(linea.descuento_adicional ?? 0),
        motivo_descuento: linea.motivo_descuento?.trim() || null,
      })),
      infoAutor,
    );
  }

  async obtenerPagos(): Promise<PagoInscripcion[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoInscripcionRepository.obtenerPagosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoInscripcionConDetalle | null> {
    if (!id) throw new Error('El id del pago es requerido');
    return await this.pagoInscripcionRepository.obtenerPagoConDetalle(id);
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) throw new Error('El id del pago es requerido');
    const motivoLimpio = validarMotivoAnulacion(motivo);
    const pagoExistente = await this.pagoInscripcionRepository.obtenerPagoPorId(id);
    if (!pagoExistente) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pagoExistente.estado !== 'activo') throw new ErrorConflicto('Este pago ya fue anulado.');
    if (await this.pagoInscripcionRepository.tieneAlumnoAsignadoEnPago(id)) {
      throw new ErrorConflicto(
        'No se puede anular la inscripción porque el alumno ya se encuentra asignado a un grado y sección. ' +
          "Si el alumno no continuará en el establecimiento, realice el retiro formal desde 'Gestión de Estudiantes'.",
      );
    }
    await this.pagoInscripcionRepository.anularPago(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) throw new Error('El id del pago es requerido');
    const pagoExistente = await this.pagoInscripcionRepository.obtenerPagoPorId(id);
    if (!pagoExistente) throw new ErrorNoEncontrado('Pago no encontrado');
    return await this.pagoInscripcionRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosInscripcion> {
    if (!fechaInicio) {
      throw new Error('La fecha de inicio es requerida');
    }
    if (!fechaFin) {
      throw new Error('La fecha de fin es requerida');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha de inicio no puede ser mayor a la fecha de fin');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
    }

    const pagos = await this.pagoInscripcionRepository.obtenerPagosParaReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const totalGeneral = pagos.reduce((acumulado, pago) => acumulado + Number(pago.total ?? 0), 0);

    return {
      pagos,
      totalGeneral,
      ciclo,
    };
  }
}
