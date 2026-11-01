import { PagoLibroServiceInterface, LineaPagoLibro } from './interfaces/pagoLibro.service.interface';
import { DatosReportePagosLibros } from './interfaces/reportes/reportesFinancieros/reportesPagoLibro/ingresoVentaLibro/datosReportePagosLibros';
import { PagoLibroRepository } from './repositories/pagoLibro.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoLibro, PagoLibroConDetalle } from './repositories/domain/pagoLibro';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarFechaConAtraso } from '../common/utils/validarFechaConAtraso';
import { validarMotivoAnulacion } from '../common/utils/validarMotivoAnulacion';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class PagoLibroService implements PagoLibroServiceInterface {
  constructor(
    private pagoLibroRepository: PagoLibroRepository,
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
    fecha: string,
    detalle: LineaPagoLibro[],
    infoAutor: InfoAutorBitacora,
    motivoBitacora?: string,
  ): Promise<number> {
    if (!idEncargado) throw new Error('El encargado es requerido');
    if (!idCiclo) throw new Error('El ciclo escolar es requerido');
    if (!fecha) throw new Error('La fecha del pago es requerida');
    const motivoDeLaFecha = validarFechaConAtraso(fecha, motivoBitacora, 'pago');
    if (!Array.isArray(detalle) || detalle.length === 0) throw new Error('Debe incluir al menos una línea de detalle');

    const encargado = await this.encargadoRepository.obtenerEncargadoPorId(idEncargado);
    if (!encargado) throw new ErrorNoEncontrado('Encargado no encontrado');

    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) throw new ErrorNoEncontrado('Ciclo escolar no encontrado');

    for (const linea of detalle) {
      if (!linea.id_alumno) throw new Error('Cada línea debe indicar el alumno');
      if (linea.tipo !== 'libro' && linea.tipo !== 'paquete') {
        throw new Error(`El tipo de línea debe ser "libro" o "paquete" para el alumno ${linea.id_alumno}`);
      }
      if (linea.tipo === 'libro' && !linea.id_libro) {
        throw new Error(`Debes indicar el libro para el alumno ${linea.id_alumno}`);
      }
      if (linea.tipo === 'paquete' && !linea.id_paquete) {
        throw new Error(`Debes indicar el paquete para el alumno ${linea.id_alumno}`);
      }
    }

    // Verifica que cada alumno del detalle realmente pertenezca a ese encargado
    const alumnosDelEncargado = await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
    for (const linea of detalle) {
      const perteneceAlEncargado = alumnosDelEncargado.some((alumno) => alumno.id_alumno === linea.id_alumno);
      if (!perteneceAlEncargado) throw new Error(`El alumno ${linea.id_alumno} no pertenece al encargado indicado`);
    }

    // Evita líneas duplicadas dentro del mismo pago: mismo alumno+mismo libro dos veces,
    // o el mismo alumno con dos líneas tipo='paquete' (con libros sí puede repetir alumno,
    // siempre que el libro sea distinto).
    const vistos = new Set<string>();
    for (const linea of detalle) {
      const clave = linea.tipo === 'libro' ? `${linea.id_alumno}-libro-${linea.id_libro}` : `${linea.id_alumno}-paquete`;
      if (vistos.has(clave)) {
        throw new Error(`Hay una línea duplicada para el alumno ${linea.id_alumno} en este pago`);
      }
      vistos.add(clave);
    }

    return await this.pagoLibroRepository.crearPagoConDetalle(
      { id_encargado: idEncargado, id_ciclo: idCiclo, fecha } as PagoLibro,
      detalle.map((linea) => ({
        id_alumno: linea.id_alumno,
        tipo: linea.tipo,
        id_libro: linea.tipo === 'libro' ? linea.id_libro : null,
        id_paquete: linea.tipo === 'paquete' ? linea.id_paquete : null,
      })),
      infoAutor,
      motivoDeLaFecha,
    );
  }

  async obtenerPagos(): Promise<PagoLibro[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoLibroRepository.obtenerPagosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoLibroConDetalle | null> {
    if (!id) throw new Error('El id del pago es requerido');
    return await this.pagoLibroRepository.obtenerPagoConDetalle(id);
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) throw new Error('El id del pago es requerido');
    const motivoLimpio = validarMotivoAnulacion(motivo);
    const pagoExistente = await this.pagoLibroRepository.obtenerPagoPorId(id);
    if (!pagoExistente) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pagoExistente.estado !== 'activo') throw new ErrorConflicto('Este pago ya fue anulado.');
    await this.pagoLibroRepository.anularPago(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) throw new Error('El id del pago es requerido');
    const pagoExistente = await this.pagoLibroRepository.obtenerPagoPorId(id);
    if (!pagoExistente) throw new ErrorNoEncontrado('Pago no encontrado');
    return await this.pagoLibroRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosLibros> {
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

    const [pagos, resumenLibros, resumenPaquetes] = await Promise.all([
      this.pagoLibroRepository.obtenerPagosParaReporte(fechaInicio, fechaFin, idCiclo),
      this.pagoLibroRepository.obtenerResumenLibrosVendidos(fechaInicio, fechaFin, idCiclo),
      this.pagoLibroRepository.obtenerResumenPaquetesVendidos(fechaInicio, fechaFin, idCiclo),
    ]);

    const totalLibrosVendidos = resumenLibros.reduce((acc, r) => acc + r.cantidad, 0);
    const totalPaquetesVendidos = resumenPaquetes.reduce((acc, r) => acc + r.cantidad, 0);
    const totalGeneral = pagos.reduce((acc, p) => acc + Number(p.total ?? 0), 0);

    return {
      pagos,
      resumenLibros,
      resumenPaquetes,
      totalLibrosVendidos,
      totalPaquetesVendidos,
      totalGeneral,
      ciclo,
    };
  }
}
