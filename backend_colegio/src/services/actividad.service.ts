import { ActividadServiceInterface } from './interfaces/actividad.service.interface';
import { ActividadRepository } from './repositories/actividad.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Actividad } from './repositories/domain/actividad';
import { HistorialPrecioActividad } from './repositories/domain/historialPrecioActividad';
import {
  DatosReporteActividadesProgramadas,
  ResumenActividadesReporte,
} from './interfaces/reportes/reportesAcademicos/reportesActividades/actividadesProgramadas/datosReporteActividadesProgramadas';

export class ActividadService implements ActividadServiceInterface {
  constructor(
    private actividadRepository: ActividadRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  async crearActividad(actividad: Actividad): Promise<number> {
    // monto puede ser 0 (actividad sin costo, ej. dentro del colegio): no usar !actividad.monto,
    // que trata 0 como "falta el dato". Solo se exige que venga informado y no sea negativo.
    if (
      !actividad.nombre ||
      !actividad.tipo ||
      !actividad.fecha_actividad ||
      actividad.monto === undefined ||
      actividad.monto === null ||
      Number(actividad.monto) < 0
    ) {
      throw new Error('Faltan datos para crear la actividad');
    }

    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo para registrar la actividad');
    }

    return await this.actividadRepository.crearActividad({
      ...actividad,
      id_ciclo: cicloActivo.id_ciclo as number,
    });
  }
  async obtenerActividades(): Promise<Actividad[]> {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return await this.actividadRepository.obtenerActividadesPorCiclo(cicloActivo.id_ciclo as number);
  }
  async obtenerActividadPorId(id: number): Promise<Actividad | null> {
    if (!id) {
      throw new Error('El id de la actividad es requerido');
    }
    return await this.actividadRepository.obtenerActividadPorId(id);
  }
  async actualizarActividad(
    id: number,
    actividad: Actividad,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    if (
      !id ||
      !actividad.nombre ||
      !actividad.tipo ||
      !actividad.fecha_actividad ||
      actividad.monto === undefined ||
      actividad.monto === null ||
      Number(actividad.monto) < 0
    ) {
      throw new Error('Faltan datos para actualizar la actividad');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(id);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    await this.actividadRepository.actualizarActividad(id, actividad, idUsuario, motivo, fechaModificacion);
  }
  async activarActividad(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la actividad es requerido');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(id);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    await this.actividadRepository.activarActividad(id);
  }
  async anularActividad(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la actividad es requerido');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(id);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    await this.actividadRepository.anularActividad(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteActividadesProgramadas> {
    if (!fechaInicio || !fechaFin) {
      throw new Error('Debes indicar el rango de fechas');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha desde no puede ser mayor a la fecha hasta');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }
    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new Error('Ciclo escolar no encontrado');
    }

    const filas = await this.actividadRepository.obtenerActividadesParaReporte(fechaInicio, fechaFin, idCiclo);

    const resumen: ResumenActividadesReporte = {
      totalRegistros: filas.length,
      activas: filas.filter((fila) => fila.estado === 'activa').length,
      anuladas: filas.filter((fila) => fila.estado === 'anulada').length,
      finalizadas: filas.filter((fila) => fila.estado === 'finalizada').length,
    };

    return {
      anioCiclo: ciclo.anio as number,
      resumen,
      filas: filas.map((fila) => ({
        nombre: fila.nombre,
        tipo: fila.tipo,
        fechaActividad: fila.fecha_actividad,
        horaInicio: fila.hora_inicio,
        monto: fila.monto,
        estado: fila.estado,
      })),
    };
  }

  async obtenerHistorialPrecio(idActividad: number): Promise<HistorialPrecioActividad[]> {
    if (!idActividad) {
      throw new Error('El id de la actividad es requerido');
    }
    const actividadExistente = await this.actividadRepository.obtenerActividadPorId(idActividad);
    if (!actividadExistente) {
      throw new Error('Actividad no encontrada');
    }
    return await this.actividadRepository.obtenerHistorialPrecio(idActividad);
  }
}
