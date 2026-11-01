import {
  PagoActividadServiceInterface,
  LineaPagoActividad,
} from './interfaces/pagoActividad.service.interface';
import { DatosReportePagosActividades } from './interfaces/reportes/reportesFinancieros/reportesPagoActividad/ingresoActividad/datosReportePagosActividades';
import { ResumenActividadReporte } from './interfaces/reportes/reportesFinancieros/reportesPagoActividad/ingresoActividad/resumenActividadReporte';
import { PagoActividadRepository } from './repositories/pagoActividad.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { ActividadRepository } from './repositories/actividad.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { PagoActividad, PagoActividadConDetalle } from './repositories/domain/pagoActividad';
import { Actividad } from './repositories/domain/actividad';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarFechaConAtraso } from '../common/utils/validarFechaConAtraso';
import { validarMotivoAnulacion } from '../common/utils/validarMotivoAnulacion';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class PagoActividadService implements PagoActividadServiceInterface {
  constructor(
    private pagoActividadRepository: PagoActividadRepository,
    private encargadoRepository: EncargadoRepository,
    private actividadRepository: ActividadRepository,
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
    detalle: LineaPagoActividad[],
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
      if (!linea.id_actividad || !linea.id_alumno) {
        throw new Error('Cada línea debe indicar la actividad y el alumno');
      }
    }

    const alumnosDelEncargado = await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
    for (const linea of detalle) {
      const perteneceAlEncargado = alumnosDelEncargado.some((alumno) => alumno.id_alumno === linea.id_alumno);
      if (!perteneceAlEncargado) {
        throw new Error(`El alumno ${linea.id_alumno} no pertenece al encargado indicado`);
      }
    }

    const combinacionesVistas = new Set<string>();
    for (const linea of detalle) {
      const clave = `${linea.id_alumno}-${linea.id_actividad}`;
      if (combinacionesVistas.has(clave)) {
        throw new Error(`El alumno ${linea.id_alumno} está duplicado para la misma actividad en este pago`);
      }
      combinacionesVistas.add(clave);
    }

    const cicloActivo = await this.obtenerCicloActivo();

    const actividadesPorId = new Map<number, Actividad>();
    for (const idActividad of new Set(detalle.map((linea) => linea.id_actividad))) {
      const actividad = await this.actividadRepository.obtenerActividadPorId(idActividad);
      if (!actividad || actividad.estado !== 'activa') {
        throw new Error('La actividad seleccionada no existe o no está activa');
      }
      if (actividad.id_ciclo !== cicloActivo.id_ciclo) {
        throw new Error(`La actividad "${actividad.nombre}" no pertenece al ciclo escolar activo`);
      }
      actividadesPorId.set(idActividad, actividad);
    }

    for (const linea of detalle) {
      const yaPago = await this.pagoActividadRepository.existePagoActivoParaAlumnoYActividad(
        linea.id_alumno,
        linea.id_actividad,
      );
      if (yaPago) {
        const actividad = actividadesPorId.get(linea.id_actividad) as Actividad;
        throw new Error(`El alumno ${linea.id_alumno} ya pagó la actividad ${actividad.nombre}`);
      }
    }

    return await this.pagoActividadRepository.crearPagoConDetalle(
      {
        id_encargado: idEncargado,
        id_ciclo: cicloActivo.id_ciclo as number,
        fecha,
      } as PagoActividad,
      detalle.map((linea) => ({
        id_actividad: linea.id_actividad,
        id_alumno: linea.id_alumno,
      })),
      infoAutor,
      motivoDeLaFecha,
    );
  }

  async obtenerPagos(): Promise<PagoActividad[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.pagoActividadRepository.obtenerPagosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerPagoConDetalle(id: number): Promise<PagoActividadConDetalle | null> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    return await this.pagoActividadRepository.obtenerPagoConDetalle(id);
  }

  async anularPago(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const motivoLimpio = validarMotivoAnulacion(motivo);
    const pagoExistente = await this.pagoActividadRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new ErrorNoEncontrado('Pago no encontrado');
    }
    if (pagoExistente.estado !== 'activo') {
      throw new ErrorConflicto('Este pago ya fue anulado.');
    }
    await this.pagoActividadRepository.anularPago(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id del pago es requerido');
    }
    const pagoExistente = await this.pagoActividadRepository.obtenerPagoPorId(id);
    if (!pagoExistente) {
      throw new ErrorNoEncontrado('Pago no encontrado');
    }
    return await this.pagoActividadRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReportePagosActividades> {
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

    const pagos = await this.pagoActividadRepository.obtenerPagosParaReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const resumenPorActividad = new Map<string, ResumenActividadReporte>();
    for (const pago of pagos) {
      for (const linea of pago.detalle) {
        const nombre = linea.actividad ?? 'Actividad';
        const acumulado = resumenPorActividad.get(nombre) ?? { nombre, cantidad: 0, monto: 0 };
        acumulado.cantidad += 1;
        acumulado.monto += Number(linea.subtotal ?? 0);
        resumenPorActividad.set(nombre, acumulado);
      }
    }

    const totalGeneral = pagos.reduce((acumulado, pago) => acumulado + Number(pago.total ?? 0), 0);

    return {
      pagos,
      resumenPorActividad: Array.from(resumenPorActividad.values()),
      totalGeneral,
      ciclo,
    };
  }
}
