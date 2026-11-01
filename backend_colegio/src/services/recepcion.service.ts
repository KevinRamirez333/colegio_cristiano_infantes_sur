import { RecepcionServiceInterface } from './interfaces/recepcion.service.interface';
import { RecepcionRepository } from './repositories/recepcion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { RecepcionSemanal } from './repositories/domain/recepcionSemanal';
import { DetalleRecepcion } from './repositories/domain/detalleRecepcion';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { DatosReporteTurnosRecepcion } from './interfaces/reportes/reportesAdministrativos/reportesRecepcion/turnosRecepcion/datosReporteTurnosRecepcion';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class RecepcionService implements RecepcionServiceInterface {
  constructor(
    private recepcionRepository: RecepcionRepository,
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

  // Dos semanas con fechas que se traslapan (o idénticas) no tienen sentido dentro
  // del mismo ciclo: duplicarían a los catedráticos de recepción de esos días. Una
  // semana anulada no cuenta para este chequeo, ya que equivale a que nunca existió.
  private rangosSeTraslapan(
    inicioA: string | Date,
    finA: string | Date,
    inicioB: string | Date,
    finB: string | Date,
  ): boolean {
    return new Date(inicioA) <= new Date(finB) && new Date(inicioB) <= new Date(finA);
  }

  private async validarSinTraslape(
    idCiclo: number,
    semanaInicio: string,
    semanaFin: string,
    idExcluir?: number,
  ): Promise<void> {
    const existentes = await this.recepcionRepository.obtenerRecepcionesPorCiclo(idCiclo);
    const traslapada = existentes.find(
      (r) =>
        r.id_recepcion !== idExcluir &&
        r.estado !== 'anulado' &&
        this.rangosSeTraslapan(semanaInicio, semanaFin, r.semana_inicio, r.semana_fin),
    );
    if (traslapada) {
      throw new ErrorConflicto('Ya existe una semana de recepcion con fechas que se traslapan con las indicadas');
    }
  }

  async crearRecepcion(recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!recepcion.id_ciclo || !recepcion.semana_inicio || !recepcion.semana_fin) {
      throw new Error('Faltan datos para crear la semana de recepcion');
    }
    if (new Date(recepcion.semana_fin) <= new Date(recepcion.semana_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    await this.validarSinTraslape(recepcion.id_ciclo, recepcion.semana_inicio, recepcion.semana_fin);
    return await this.recepcionRepository.crearRecepcion(recepcion, infoAutor);
  }
  async obtenerRecepciones(): Promise<RecepcionSemanal[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.recepcionRepository.obtenerRecepcionesPorCiclo(cicloActivo.id_ciclo as number);
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionSemanal | null> {
    if (!id) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    return await this.recepcionRepository.obtenerRecepcionPorId(id);
  }
  async actualizarRecepcion(id: number, recepcion: RecepcionSemanal, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !recepcion.id_ciclo || !recepcion.semana_inicio || !recepcion.semana_fin) {
      throw new Error('Faltan datos para actualizar la semana de recepcion');
    }
    if (new Date(recepcion.semana_fin) <= new Date(recepcion.semana_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
    }
    if (recepcionExistente.estado === 'finalizado') {
      throw new ErrorConflicto('No se puede editar una semana de recepción finalizada');
    }
    await this.validarSinTraslape(recepcion.id_ciclo, recepcion.semana_inicio, recepcion.semana_fin, id);
    await this.recepcionRepository.actualizarRecepcion(id, recepcion, infoAutor);
  }
  async anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo de la anulación');
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
    }
    if (recepcionExistente.estado === 'finalizado') {
      throw new ErrorConflicto('No se puede anular una semana de recepción finalizada');
    }
    await this.recepcionRepository.anularRecepcion(id, infoAutor, motivoLimpio);
  }
  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
    }
    return await this.recepcionRepository.obtenerHistorialAnulacion(id);
  }
  async obtenerCatedraticosDeRecepcion(idRecepcion: number): Promise<DetalleRecepcion[]> {
    if (!idRecepcion) {
      throw new Error('El id de la semana de recepcion es requerido');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(idRecepcion);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
    }
    return await this.recepcionRepository.obtenerCatedraticosDeRecepcion(idRecepcion);
  }
  async asignarCatedraticoARecepcion(
    idRecepcion: number,
    idEmpleado: number,
    turno: string,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    if (!idRecepcion || !idEmpleado) {
      throw new Error('El id de la semana de recepcion y del empleado son requeridos');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(idRecepcion);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
    }
    if (recepcionExistente.estado === 'finalizado') {
      throw new ErrorConflicto('No se pueden asignar catedráticos a una semana de recepción finalizada');
    }
    await this.recepcionRepository.asignarCatedraticoARecepcion(idRecepcion, idEmpleado, turno || 'ambos', infoAutor);
  }
  async desvincularCatedraticoDeRecepcion(
    idRecepcion: number,
    idEmpleado: number,
    infoAutor: InfoAutorBitacora,
  ): Promise<void> {
    if (!idRecepcion || !idEmpleado) {
      throw new Error('El id de la semana de recepcion y del empleado son requeridos');
    }
    const recepcionExistente = await this.recepcionRepository.obtenerRecepcionPorId(idRecepcion);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Semana de recepcion no encontrada');
    }
    if (recepcionExistente.estado === 'finalizado') {
      throw new ErrorConflicto('No se pueden desvincular catedráticos de una semana de recepción finalizada');
    }
    await this.recepcionRepository.desvincularCatedraticoDeRecepcion(idRecepcion, idEmpleado, infoAutor);
  }
  async generarDatosReporteTurnos(fechaInicio: string, fechaFin: string): Promise<DatosReporteTurnosRecepcion> {
    if (!fechaInicio || !fechaFin) {
      throw new Error('Debes indicar el rango de fechas');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha desde no puede ser mayor a la fecha hasta');
    }

    const filas = await this.recepcionRepository.obtenerTurnosParaReporte(fechaInicio, fechaFin);

    const mapaSemanas = new Map<
      number,
      { semanaInicio: string | Date; semanaFin: string | Date; catedraticos: { nombreCompleto: string; turno: 'entrada' | 'salida' | 'ambos' }[] }
    >();
    for (const fila of filas) {
      if (!mapaSemanas.has(fila.id_recepcion)) {
        mapaSemanas.set(fila.id_recepcion, {
          semanaInicio: fila.semana_inicio,
          semanaFin: fila.semana_fin,
          catedraticos: [],
        });
      }
      mapaSemanas.get(fila.id_recepcion)!.catedraticos.push({
        nombreCompleto: `${fila.nombre} ${fila.apellido}`,
        turno: fila.turno,
      });
    }

    return { semanas: Array.from(mapaSemanas.values()) };
  }
}
