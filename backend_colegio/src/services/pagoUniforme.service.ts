import {
  PagoUniformeServiceInterface,
  LineaPagoUniforme,
} from './interfaces/pagoUniforme.service.interface';
import { DatosReportePagosUniformes } from './interfaces/reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/datosReportePagosUniformes';
import { ResumenUniformeReporte } from './interfaces/reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/resumenUniformeReporte';
import { PagoUniformeRepository } from './repositories/pagoUniforme.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { ExistenciaUniformeRepository } from './repositories/existenciaUniforme.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoUniforme, PagoUniformeConDetalle } from './repositories/domain/pagoUniforme';
import { ExistenciaUniforme } from './repositories/domain/existenciaUniforme';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarFechaConAtraso } from '../common/utils/validarFechaConAtraso';
import { validarMotivoAnulacion } from '../common/utils/validarMotivoAnulacion';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class PagoUniformeService implements PagoUniformeServiceInterface {
  constructor(
    private pagoUniformeRepository: PagoUniformeRepository,
    private encargadoRepository: EncargadoRepository,
    private existenciaUniformeRepository: ExistenciaUniformeRepository,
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
    fecha: string,
    detalle: LineaPagoUniforme[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number> {
    if (!idEncargado) {
      throw new Error('El encargado es requerido');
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
      if (!linea.id_uniforme_talla || !linea.id_alumno) {
        throw new Error('Cada línea debe indicar el uniforme con su talla y el alumno');
      }
      if (!Number.isInteger(linea.cantidad) || linea.cantidad <= 0) {
        throw new Error('La cantidad de cada línea debe ser un número entero mayor a 0');
      }
    }

    const alumnosDelEncargado =
      await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
    for (const linea of detalle) {
      const perteneceAlEncargado = alumnosDelEncargado.some(
        (alumno) => alumno.id_alumno === linea.id_alumno,
      );
      if (!perteneceAlEncargado) {
        throw new Error(`El alumno ${linea.id_alumno} no pertenece al encargado indicado`);
      }
    }

    // Cada línea vende una fila uniforme_talla; se exige que ella, el uniforme y la talla
    // estén activos.
    const existenciasPorId = new Map<number, ExistenciaUniforme>();
    for (const idUniformeTalla of new Set(detalle.map((linea) => linea.id_uniforme_talla))) {
      const existencia = await this.existenciaUniformeRepository.obtenerExistenciaPorId(idUniformeTalla);
      if (
        !existencia ||
        existencia.estado !== 'activo' ||
        existencia.uniforme_estado !== 'activo' ||
        existencia.talla_estado !== 'activo'
      ) {
        throw new Error('El uniforme o la talla seleccionada no existe o no está activa');
      }
      existenciasPorId.set(idUniformeTalla, existencia);
    }

    const cantidadPorUniformeTalla = new Map<number, number>();
    for (const linea of detalle) {
      cantidadPorUniformeTalla.set(
        linea.id_uniforme_talla,
        (cantidadPorUniformeTalla.get(linea.id_uniforme_talla) ?? 0) + linea.cantidad,
      );
    }
    for (const [idUniformeTalla, cantidadTotal] of cantidadPorUniformeTalla) {
      const existencia = existenciasPorId.get(idUniformeTalla) as ExistenciaUniforme;
      if (existencia.existencias < cantidadTotal) {
        throw new Error(
          `No hay existencias suficientes del uniforme "${existencia.uniforme}" talla ${existencia.talla}`,
        );
      }
    }

    const cicloActivo = await this.obtenerCicloActivo();

    return await this.pagoUniformeRepository.crearPagoConDetalle(
      {
        id_encargado: idEncargado,
        id_ciclo: cicloActivo.id_ciclo as number,
        fecha,
      } as PagoUniforme,
      detalle.map((linea) => ({
        id_uniforme_talla: linea.id_uniforme_talla,
        id_alumno: linea.id_alumno,
        cantidad: linea.cantidad,
      })),
      infoAutor,
      motivoDeLaFecha,
    );
  }

  async obtenerPagos(): Promise<PagoUniforme[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoUniformeRepository.obtenerPagosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoUniformeConDetalle | null> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    return await this.pagoUniformeRepository.obtenerPagoConDetalle(id);
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const motivoLimpio = validarMotivoAnulacion(motivo);
    const pagoExistente = await this.pagoUniformeRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new ErrorNoEncontrado('Pago no encontrado');
    }
    if (pagoExistente.estado !== 'activo') {
      throw new ErrorConflicto('Este pago ya fue anulado.');
    }
    await this.pagoUniformeRepository.anularPago(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const pagoExistente = await this.pagoUniformeRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new ErrorNoEncontrado('Pago no encontrado');
    }
    return await this.pagoUniformeRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosUniformes> {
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

    const pagos = await this.pagoUniformeRepository.obtenerPagosParaReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const resumenPorUniforme = new Map<string, ResumenUniformeReporte>();
    for (const pago of pagos) {
      for (const linea of pago.detalle) {
        const nombre = linea.uniforme ?? 'Uniforme';
        const talla = linea.talla ?? '';
        // Una misma prenda en dos tallas distintas se resume en filas separadas.
        const clave = `${nombre}|${talla}`;
        const acumulado = resumenPorUniforme.get(clave) ?? { nombre, talla, cantidad: 0, monto: 0 };
        acumulado.cantidad += linea.cantidad;
        acumulado.monto += Number(linea.subtotal ?? 0);
        resumenPorUniforme.set(clave, acumulado);
      }
    }

    const totalGeneral = pagos.reduce((acumulado, pago) => acumulado + Number(pago.total ?? 0), 0);

    return {
      pagos,
      resumenPorUniforme: Array.from(resumenPorUniforme.values()),
      totalGeneral,
      ciclo,
    };
  }
}
