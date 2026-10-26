import {
  PagoMensualidadServiceInterface,
  LineaPagoMensualidad,
} from './interfaces/pagoMensualidad.service.interface';
import { DatosReportePagosMensualidades } from './interfaces/reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/datosReportePagosMensualidades';
import { ResumenGradoMensualidadReporte } from './interfaces/reportes/reportesFinancieros/reportesPagoMensualidad/ingresoMensualidad/resumenGradoMensualidadReporte';
import { DatosReporteSolvenciaMensualidadAlumno } from './interfaces/reportes/reportesFinancieros/reportesPagoMensualidad/solvenciaMensualidadAlumno/datosReporteSolvenciaMensualidadAlumno';
import { PagoMensualidadRepository } from './repositories/pagoMensualidad.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { InscripcionRepository } from './repositories/inscripcion.repository';
import { PagoMensualidad, PagoMensualidadConDetalle } from './repositories/domain/pagoMensualidad';
import { ControlMensualidadFila, MesPendiente, SolvenciaMesFila } from './repositories/domain/controlMensualidad';
import { HistorialAnulacionMensualidad } from './repositories/domain/historialAnulacionMensualidad';
import { InfoAutorBitacora } from './repositories/domain/bitacora';

// a solvencia de
// mensualidad solo se evalúa de enero a octubre (10 meses), sin importar la fecha_fin
// real del ciclo escolar seleccionado.
const MESES_SOLVENCIA_MENSUALIDAD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Mismo largo que historial_anulaciones_mensualidades.motivo (VARCHAR(500)).
const LONGITUD_MAXIMA_MOTIVO_ANULACION = 500;

export class PagoMensualidadService implements PagoMensualidadServiceInterface {
  constructor(
    private pagoMensualidadRepository: PagoMensualidadRepository,
    private encargadoRepository: EncargadoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
    private inscripcionRepository: InscripcionRepository,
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
    numeroComprobante: string,
    fecha: string,
    detalle: LineaPagoMensualidad[],
  ): Promise<number> {
    if (!idEncargado) {
      throw new Error('El encargado es requerido');
    }
    if (!numeroComprobante || !/^[0-9]{1,10}$/.test(numeroComprobante)) {
      throw new Error('El número de comprobante es requerido y debe ser numérico (máximo 10 dígitos)');
    }
    if (!fecha) {
      throw new Error('La fecha del pago es requerida');
    }
    if (!Array.isArray(detalle) || detalle.length === 0) {
      throw new Error('Debe incluir al menos una línea de detalle');
    }

    const encargado = await this.encargadoRepository.obtenerEncargadoPorId(idEncargado);
    if (!encargado) {
      throw new Error('Encargado no encontrado');
    }

    for (const linea of detalle) {
      if (!linea.id_alumno || !linea.id_inscripcion) {
        throw new Error('Cada línea debe indicar el alumno y la inscripción');
      }
      if (!Number.isInteger(linea.mes) || linea.mes < 1 || linea.mes > 12) {
        throw new Error('El mes debe estar entre 1 y 12');
      }
    }

    // Evita líneas duplicadas (mismo alumno + mismo mes) dentro del mismo recibo
    const combinacionesVistas = new Set<string>();
    for (const linea of detalle) {
      const clave = `${linea.id_alumno}-${linea.mes}`;
      if (combinacionesVistas.has(clave)) {
        throw new Error(`El alumno ${linea.id_alumno} está duplicado para el mes ${linea.mes} en este pago`);
      }
      combinacionesVistas.add(clave);
    }

    const alumnosDelEncargado = await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
    for (const linea of detalle) {
      const perteneceAlEncargado = alumnosDelEncargado.some((alumno) => alumno.id_alumno === linea.id_alumno);
      if (!perteneceAlEncargado) {
        throw new Error(`El alumno ${linea.id_alumno} no pertenece al encargado indicado`);
      }
    }

    const cicloActivo = await this.obtenerCicloActivo();

    const comprobanteYaUsado = await this.pagoMensualidadRepository.existeComprobanteEnCiclo(
      numeroComprobante,
      cicloActivo.id_ciclo as number,
    );
    if (comprobanteYaUsado) {
      throw new Error(`El número de comprobante ${numeroComprobante} ya fue utilizado en este ciclo escolar`);
    }

    for (const linea of detalle) {
      const inscripcion = await this.inscripcionRepository.obtenerInscripcionPorId(linea.id_inscripcion);
      if (!inscripcion) {
        throw new Error('La inscripción indicada no existe');
      }
      if (inscripcion.id_alumno !== linea.id_alumno) {
        throw new Error(`La inscripción indicada no pertenece al alumno ${linea.id_alumno}`);
      }
      if (inscripcion.id_ciclo !== cicloActivo.id_ciclo) {
        throw new Error(`La inscripción del alumno ${linea.id_alumno} no pertenece al ciclo escolar activo`);
      }
    }

    return await this.pagoMensualidadRepository.crearPagoConDetalle(
      {
        id_encargado: idEncargado,
        id_ciclo: cicloActivo.id_ciclo as number,
        numero_comprobante: numeroComprobante,
        fecha,
      } as PagoMensualidad,
      detalle.map((linea) => ({
        id_alumno: linea.id_alumno,
        id_inscripcion: linea.id_inscripcion,
        mes: linea.mes,
      })),
    );
  }

  async obtenerPagos(): Promise<PagoMensualidad[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoMensualidadRepository.obtenerPagosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoMensualidadConDetalle | null> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    return await this.pagoMensualidadRepository.obtenerPagoConDetalle(id);
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    if (!motivo?.trim()) {
      throw new Error('Debes indicar el motivo de la anulación');
    }
    if (motivo.trim().length > LONGITUD_MAXIMA_MOTIVO_ANULACION) {
      throw new Error(`El motivo no puede superar los ${LONGITUD_MAXIMA_MOTIVO_ANULACION} caracteres`);
    }
    const pagoExistente = await this.pagoMensualidadRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new Error('Pago no encontrado');
    }
    if (pagoExistente.estado !== 'activo') {
      throw new Error('Este pago ya fue anulado.');
    }
    await this.pagoMensualidadRepository.anularPago(id, infoAutor, motivo.trim());
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacionMensualidad[]> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const pagoExistente = await this.pagoMensualidadRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new Error('Pago no encontrado');
    }
    return await this.pagoMensualidadRepository.obtenerHistorialAnulacion(id);
  }

  async obtenerMesesPendientes(idInscripcion: number): Promise<MesPendiente[]> {
    if (!idInscripcion) {
      throw new Error('El id de la inscripción es requerido');
    }
    const inscripcion = await this.inscripcionRepository.obtenerInscripcionPorId(idInscripcion);
    if (!inscripcion) {
      throw new Error('Inscripción no encontrada');
    }
    const cicloActivo = await this.obtenerCicloActivo();
    if (inscripcion.id_ciclo !== cicloActivo.id_ciclo) {
      throw new Error('La inscripción no pertenece al ciclo escolar activo');
    }
    return await this.pagoMensualidadRepository.obtenerMesesPendientes(idInscripcion, cicloActivo.id_ciclo as number);
  }

  async obtenerControlMensualidades(
    mes: number,
    idGrado?: number | null,
    idGradoSeccion?: number | null,
  ): Promise<ControlMensualidadFila[]> {
    if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
      throw new Error('El mes debe estar entre 1 y 12');
    }
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoMensualidadRepository.obtenerControlMensualidades(
      cicloActivo.id_ciclo as number,
      mes,
      idGrado ?? null,
      idGradoSeccion ?? null,
    );
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosMensualidades> {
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
      throw new Error('Ciclo escolar no encontrado');
    }

    const pagos = await this.pagoMensualidadRepository.obtenerPagosParaReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const resumenPorGrado = new Map<string, ResumenGradoMensualidadReporte>();
    let totalMensualidadesPagadas = 0;
    for (const pago of pagos) {
      for (const linea of pago.detalle) {
        const nombre = linea.grado ?? 'Grado';
        const precio = Number(linea.monto_pagado ?? 0);
        const acumulado = resumenPorGrado.get(nombre) ?? { nombre, cantidad: 0, precio, monto: 0 };
        acumulado.cantidad += 1;
        acumulado.monto += precio;
        resumenPorGrado.set(nombre, acumulado);
        totalMensualidadesPagadas += 1;
      }
    }

    const totalGeneral = pagos.reduce((acumulado, pago) => acumulado + Number(pago.total ?? 0), 0);

    return {
      pagos,
      resumenPorGrado: Array.from(resumenPorGrado.values()),
      totalMensualidadesPagadas,
      totalGeneral,
      ciclo,
    };
  }

  async generarDatosReporteSolvencia(idAlumno: string, idCiclo: number): Promise<DatosReporteSolvenciaMensualidadAlumno> {
    if (!idAlumno) {
      throw new Error('El alumno es requerido');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new Error('Ciclo escolar no encontrado');
    }

    const inscripcion = await this.inscripcionRepository.obtenerInscripcionActivaDeAlumnoEnCiclo(idAlumno, idCiclo);
    if (!inscripcion) {
      throw new Error('El alumno no tiene una inscripción activa en el ciclo escolar seleccionado');
    }

    const pagos = await this.pagoMensualidadRepository.obtenerPagosPorInscripcionYCiclo(
      inscripcion.id_inscripcion as number,
      idCiclo,
    );
    const pagosPorMes = new Map(pagos.map((pago) => [pago.mes, pago]));

    let mesesPagados = 0;
    let totalPagado = 0;
    const filas: SolvenciaMesFila[] = MESES_SOLVENCIA_MENSUALIDAD.map((mes) => {
      const pago = pagosPorMes.get(mes);
      if (!pago) {
        return { mes, anio: ciclo.anio, estado: 'pendiente', monto_pagado: null, fecha: null };
      }
      mesesPagados += 1;
      totalPagado += Number(pago.monto_pagado);
      return { mes, anio: ciclo.anio, estado: 'pagado', monto_pagado: pago.monto_pagado, fecha: pago.fecha };
    });

    return {
      idAlumno,
      alumno: inscripcion.alumno as string,
      grado: inscripcion.grado as string,
      seccion: inscripcion.seccion as string,
      ciclo,
      filas,
      mesesPagados,
      mesesPendientes: MESES_SOLVENCIA_MENSUALIDAD.length - mesesPagados,
      totalPagado,
    };
  }
}
