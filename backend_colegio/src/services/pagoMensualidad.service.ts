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
import {
  FiltrosPagosMensualidad,
  PagoMensualidad,
  PagoMensualidadConDetalle,
  PaginaPagosMensualidad,
} from './repositories/domain/pagoMensualidad';
import { ControlMensualidadFila, MesPendiente, SolvenciaMesFila } from './repositories/domain/controlMensualidad';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarFechaConAtraso } from '../common/utils/validarFechaConAtraso';
import { validarMotivoAnulacion } from '../common/utils/validarMotivoAnulacion';
import { mesesDelCiclo } from '../common/utils/mesesDelCiclo';
import { aTextoFecha } from '../common/utils/aTextoFecha';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

const ESTADOS_VALIDOS = ['activo', 'inactivo'];
const REGISTROS_POR_PAGINA_PREDETERMINADO = 25;
const REGISTROS_POR_PAGINA_MAXIMO = 100;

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
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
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
    const motivoDeLaFecha = validarFechaConAtraso(fecha, motivoBitacora, 'pago');
    if (!Array.isArray(detalle) || detalle.length === 0) {
      throw new Error('Debe incluir al menos una línea de detalle');
    }

    const encargado = await this.encargadoRepository.obtenerEncargadoPorId(idEncargado);
    if (!encargado) {
      throw new ErrorNoEncontrado('Encargado no encontrado');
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
      throw new ErrorConflicto(`El número de comprobante ${numeroComprobante} ya fue utilizado en este ciclo escolar`);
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
      infoAutor,
      motivoDeLaFecha,
    );
  }

  async obtenerPagos(
    filtros: Partial<Omit<FiltrosPagosMensualidad, 'estado'>> & { estado?: string },
  ): Promise<PaginaPagosMensualidad> {
    if (filtros.estado && !ESTADOS_VALIDOS.includes(filtros.estado)) {
      throw new Error('El estado indicado no es válido');
    }
    if (filtros.mes !== undefined && (!Number.isInteger(filtros.mes) || filtros.mes < 1 || filtros.mes > 12)) {
      throw new Error('El mes indicado no es válido');
    }

    const filtrosNormalizados: FiltrosPagosMensualidad = {
      texto: filtros.texto?.trim() || undefined,
      estado: (filtros.estado as FiltrosPagosMensualidad['estado']) || undefined,
      mes: filtros.mes,
      pagina: Math.max(1, Math.floor(filtros.pagina ?? 1)),
      por_pagina: Math.min(
        REGISTROS_POR_PAGINA_MAXIMO,
        Math.max(1, Math.floor(filtros.por_pagina ?? REGISTROS_POR_PAGINA_PREDETERMINADO)),
      ),
    };

    const idCiclo = (await this.obtenerCicloActivo()).id_ciclo as number;
    const [pagos, total, totalesPorEstado] = await Promise.all([
      this.pagoMensualidadRepository.obtenerPagosPaginados(idCiclo, filtrosNormalizados),
      this.pagoMensualidadRepository.contarPagos(idCiclo, filtrosNormalizados),
      this.pagoMensualidadRepository.contarPagosPorEstado(idCiclo, filtrosNormalizados),
    ]);

    return {
      pagos,
      total,
      totales_por_estado: totalesPorEstado,
      pagina: filtrosNormalizados.pagina,
      por_pagina: filtrosNormalizados.por_pagina,
    };
  }

  async obtenerMesesDelCicloActivo(): Promise<MesPendiente[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoMensualidadRepository.obtenerMesesDelCiclo(cicloActivo.id_ciclo as number);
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
    const motivoLimpio = validarMotivoAnulacion(motivo);
    const pagoExistente = await this.pagoMensualidadRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new ErrorNoEncontrado('Pago no encontrado');
    }
    if (pagoExistente.estado !== 'activo') {
      throw new ErrorConflicto('Este pago ya fue anulado.');
    }
    await this.pagoMensualidadRepository.anularPago(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const pagoExistente = await this.pagoMensualidadRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new ErrorNoEncontrado('Pago no encontrado');
    }
    return await this.pagoMensualidadRepository.obtenerHistorialAnulacion(id);
  }

  async obtenerMesesPendientes(idInscripcion: number): Promise<MesPendiente[]> {
    if (!idInscripcion) {
      throw new Error('El id de la inscripción es requerido');
    }
    const inscripcion = await this.inscripcionRepository.obtenerInscripcionPorId(idInscripcion);
    if (!inscripcion) {
      throw new ErrorNoEncontrado('Inscripción no encontrada');
    }
    if (inscripcion.estado !== 'activo') {
      throw new Error('La inscripción del alumno está inactiva');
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
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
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
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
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

    // Los meses a evaluar son los que cubre el ciclo escolar (fecha_inicio a fecha_fin),
    // la misma regla que usan los meses pendientes del cobro.
    const mesesDelPeriodo = mesesDelCiclo(aTextoFecha(ciclo.fecha_inicio), aTextoFecha(ciclo.fecha_fin));

    let mesesPagados = 0;
    let totalPagado = 0;
    const filas: SolvenciaMesFila[] = mesesDelPeriodo.map(({ mes }) => {
      const pago = pagosPorMes.get(mes);
      if (!pago) {
        return { mes, anio: ciclo.anio, estado: 'pendiente', monto_pagado: null, fecha: null, numero_comprobante: null };
      }
      mesesPagados += 1;
      totalPagado += Number(pago.monto_pagado);
      return {
        mes,
        anio: ciclo.anio,
        estado: 'pagado',
        monto_pagado: pago.monto_pagado,
        fecha: pago.fecha,
        numero_comprobante: pago.numero_comprobante,
      };
    });

    return {
      idAlumno,
      alumno: inscripcion.alumno as string,
      grado: inscripcion.grado as string,
      seccion: inscripcion.seccion as string,
      ciclo,
      filas,
      mesesPagados,
      mesesPendientes: filas.length - mesesPagados,
      totalPagado,
    };
  }
}
