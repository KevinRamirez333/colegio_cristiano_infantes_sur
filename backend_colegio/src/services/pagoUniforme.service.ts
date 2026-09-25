import {
  PagoUniformeServiceInterface,
  LineaPagoUniforme,
} from './interfaces/pagoUniforme.service.interface';
import { DatosReportePagosUniformes } from './interfaces/reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/datosReportePagosUniformes';
import { ResumenUniformeReporte } from './interfaces/reportes/reportesFinancieros/reportesPagoUniforme/ingresoVentaUniforme/resumenUniformeReporte';
import { PagoUniformeRepository } from './repositories/pagoUniforme.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { UniformeRepository } from './repositories/uniforme.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoUniforme, PagoUniformeConDetalle } from './repositories/domain/pagoUniforme';
import { Uniforme } from './repositories/domain/uniforme';

export class PagoUniformeService implements PagoUniformeServiceInterface {
  constructor(
    private pagoUniformeRepository: PagoUniformeRepository,
    private encargadoRepository: EncargadoRepository,
    private uniformeRepository: UniformeRepository,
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
  ): Promise<number> {
    if (!idEncargado) {
      throw new Error('El encargado es requerido');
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
      if (!linea.id_uniforme || !linea.id_alumno) {
        throw new Error('Cada línea debe indicar el uniforme y el alumno');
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

    const uniformesPorId = new Map<number, Uniforme>();
    for (const idUniforme of new Set(detalle.map((linea) => linea.id_uniforme))) {
      const uniforme = await this.uniformeRepository.obtenerUniformePorId(idUniforme);
      if (!uniforme || uniforme.estado !== 'activo') {
        throw new Error('El uniforme seleccionado no existe o no está activo');
      }
      uniformesPorId.set(idUniforme, uniforme);
    }

    const cantidadPorUniforme = new Map<number, number>();
    for (const linea of detalle) {
      cantidadPorUniforme.set(
        linea.id_uniforme,
        (cantidadPorUniforme.get(linea.id_uniforme) ?? 0) + linea.cantidad,
      );
    }
    for (const [idUniforme, cantidadTotal] of cantidadPorUniforme) {
      const uniforme = uniformesPorId.get(idUniforme) as Uniforme;
      if (uniforme.existencias < cantidadTotal) {
        throw new Error(`No hay existencias suficientes del uniforme "${uniforme.nombre}"`);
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
        id_uniforme: linea.id_uniforme,
        id_alumno: linea.id_alumno,
        cantidad: linea.cantidad,
      })),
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

  async anularPago(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const pagoExistente = await this.pagoUniformeRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new Error('Pago no encontrado');
    }
    if (pagoExistente.estado !== 'activo') {
      throw new Error('Este pago ya fue anulado.');
    }
    await this.pagoUniformeRepository.anularPago(id);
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
      throw new Error('Ciclo escolar no encontrado');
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
        const acumulado = resumenPorUniforme.get(nombre) ?? { nombre, cantidad: 0, monto: 0 };
        acumulado.cantidad += linea.cantidad;
        acumulado.monto += Number(linea.subtotal ?? 0);
        resumenPorUniforme.set(nombre, acumulado);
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
