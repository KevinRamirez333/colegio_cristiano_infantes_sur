import { CicloEscolarServiceInterface } from './interfaces/cicloEscolar.service.interface';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { CicloEscolar } from './repositories/domain/cicloEscolar';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { HistorialFechaFinCiclo } from './repositories/domain/historialFechaFinCiclo';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';

// Una columna DATE llega de mysql2 como Date (a medianoche local) o, si ya viene del
// frontend, como texto: ambas se llevan a 'YYYY-MM-DD' para poder compararlas.
function aTextoFecha(valor: string | Date): string {
  if (valor instanceof Date) {
    const mes = String(valor.getMonth() + 1).padStart(2, '0');
    const dia = String(valor.getDate()).padStart(2, '0');
    return `${valor.getFullYear()}-${mes}-${dia}`;
  }
  return String(valor).slice(0, 10);
}

export class CicloEscolarService implements CicloEscolarServiceInterface {
  constructor(private cicloEscolarRepository: CicloEscolarRepository) {}

  // El año de cada mes de mensualidad se toma de ciclo_escolar.anio (detalle_pago_mensualidad
  // ya no guarda `anio`), así que el ciclo debe caer completo dentro de su año calendario.
  private validarFechasEnElAnio(ciclo: CicloEscolar): void {
    const anioInicio = Number(String(ciclo.fecha_inicio).slice(0, 4));
    const anioFin = Number(String(ciclo.fecha_fin).slice(0, 4));
    if (anioInicio !== Number(ciclo.anio) || anioFin !== Number(ciclo.anio)) {
      throw new Error('Las fechas de inicio y fin del ciclo deben estar dentro del año del ciclo escolar');
    }
  }

  // El año llega como número o como texto: se le quitan los espacios y debe ser un
  // año de 4 dígitos (si no, "2026 " o "20 26" se guardarían distinto a "2026").
  private normalizarAnio(anio: unknown): number {
    const texto = String(anio ?? '').trim();
    if (!/^\d{4}$/.test(texto)) {
      throw new Error('El año del ciclo escolar debe tener 4 dígitos');
    }
    return Number(texto);
  }

  async crearCiclo(ciclo: CicloEscolar, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!ciclo.anio || !ciclo.fecha_inicio || !ciclo.fecha_fin) {
      throw new Error('Faltan datos para crear el ciclo escolar');
    }
    const anio = this.normalizarAnio(ciclo.anio);
    if (new Date(ciclo.fecha_fin) <= new Date(ciclo.fecha_inicio)) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    this.validarFechasEnElAnio({ ...ciclo, anio });

    // La tabla ya no tiene UNIQUE(anio) (un año anulado debe poder volver a crearse):
    // se rechaza solo si ya existe un ciclo activo o cerrado de ese año.
    if (await this.cicloEscolarRepository.existeCicloNoAnuladoPorAnio(anio)) {
      throw new Error(`Ya existe un ciclo escolar para el año ${anio}`);
    }

    // El repositorio cierra el ciclo activo y crea el nuevo en una sola transacción.
    return await this.cicloEscolarRepository.crear(
      {
        anio,
        descripcion: ciclo.descripcion?.trim() || null,
        fecha_inicio: ciclo.fecha_inicio,
        fecha_fin: ciclo.fecha_fin,
      },
      infoAutor,
    );
  }

  async obtenerCiclos(): Promise<CicloEscolar[]> {
    return await this.cicloEscolarRepository.obtenerCiclos();
  }

  async obtenerTodosCiclos(): Promise<CicloEscolar[]> {
    return await this.cicloEscolarRepository.obtenerTodosCiclos();
  }

  async obtenerCicloPorId(id: number): Promise<CicloEscolar | null> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    return await this.cicloEscolarRepository.obtenerCicloPorId(id);
  }

  // Solo se pueden cambiar la descripción y la fecha de fin. El año y la fecha de inicio
  // son inmutables: el año lo muestran pagos, planillas, reportes, etc. vía JOIN (cambiarlo
  // reescribiría todos esos registros) y la fecha de inicio define los meses que cubre el
  // ciclo (mesesDelCiclo). Si se creó con un año equivocado, se anula y se crea otro.
  async actualizarCiclo(id: number, infoAutor: InfoAutorBitacora, ciclo: CicloEscolar, motivo?: string): Promise<void> {
    if (!id || !ciclo.fecha_fin) {
      throw new Error('Faltan datos para actualizar el ciclo escolar');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    if (cicloExistente.estado === 'anulado') {
      throw new Error('No se puede editar un ciclo escolar anulado');
    }
    if (
      ciclo.anio !== undefined &&
      ciclo.anio !== null &&
      this.normalizarAnio(ciclo.anio) !== Number(cicloExistente.anio)
    ) {
      throw new Error('El año del ciclo escolar no se puede modificar; anula el ciclo y crea uno nuevo');
    }
    const fechaInicio = aTextoFecha(cicloExistente.fecha_inicio);
    if (ciclo.fecha_inicio && aTextoFecha(ciclo.fecha_inicio) !== fechaInicio) {
      throw new Error('La fecha de inicio del ciclo escolar no se puede modificar');
    }

    const fechaFinAnterior = aTextoFecha(cicloExistente.fecha_fin);
    const fechaFinNueva = aTextoFecha(ciclo.fecha_fin);
    if (fechaFinNueva <= fechaInicio) {
      throw new Error('La fecha de fin debe ser posterior a la fecha de inicio');
    }
    this.validarFechasEnElAnio({ ...ciclo, anio: Number(cicloExistente.anio), fecha_inicio: fechaInicio });

    const cicloActualizado = {
      ...ciclo,
      anio: Number(cicloExistente.anio),
      descripcion: ciclo.descripcion?.trim() || null,
      fecha_fin: fechaFinNueva,
    };

    if (fechaFinNueva === fechaFinAnterior) {
      await this.cicloEscolarRepository.actualizarCiclo(id, cicloActualizado, infoAutor, null);
      return;
    }

    // Cambiar la fecha de fin exige motivo y deja bitácora, y no puede dejar fuera del
    // ciclo movimientos ya capturados (pagos, egresos, planillas, meses de mensualidad).
    if (!motivo?.trim()) {
      throw new Error('Debes indicar el motivo del cambio de la fecha de fin');
    }
    const ultimoMovimiento = await this.cicloEscolarRepository.obtenerUltimoMovimiento(id);
    if (ultimoMovimiento.ultimaFecha && fechaFinNueva < ultimoMovimiento.ultimaFecha) {
      throw new Error(
        `La fecha de fin no puede ser anterior al último movimiento registrado en el ciclo (${ultimoMovimiento.ultimaFecha})`,
      );
    }
    if (ultimoMovimiento.ultimoMesPagado && Number(fechaFinNueva.slice(5, 7)) < ultimoMovimiento.ultimoMesPagado) {
      throw new Error('La fecha de fin deja fuera del ciclo meses de mensualidad que ya fueron pagados');
    }

    await this.cicloEscolarRepository.actualizarCiclo(id, cicloActualizado, infoAutor, motivo.trim());
  }

  async cerrarCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para cerrar el ciclo escolar');
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    if (cicloExistente.estado === 'anulado') {
      throw new Error('Un ciclo escolar anulado no se puede cerrar');
    }
    await this.cicloEscolarRepository.cerrarCiclo(id, infoAutor, motivoLimpio);
  }

  async reabrirCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para reabrir el ciclo escolar');
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    if (cicloExistente.estado === 'anulado') {
      throw new Error('Un ciclo escolar anulado no se puede reabrir');
    }
    // El repositorio cierra el ciclo que estaba activo y reabre este en una sola transacción.
    await this.cicloEscolarRepository.reabrirCiclo(id, infoAutor, motivoLimpio);
  }

  async anularCiclo(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    if (!motivo?.trim()) {
      throw new Error('Debes indicar el motivo de la anulación');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    if (cicloExistente.estado === 'anulado') {
      throw new Error('Este ciclo escolar ya está anulado');
    }
    // Un ciclo con información vigente no se puede anular (impacto crítico): primero hay
    // que anular esos registros desde su módulo (ej. el pago registrado por error).
    const modulosConRegistros = await this.cicloEscolarRepository.obtenerModulosConRegistrosVigentes(id);
    if (modulosConRegistros.length > 0) {
      throw new Error(
        `No se puede anular el ciclo ${cicloExistente.anio} porque tiene registros vigentes en: ` +
          `${modulosConRegistros.join(', ')}. Revisa esos módulos y, si corresponde, anula los ` +
          'registros erróneos antes de anular el ciclo.',
      );
    }
    await this.cicloEscolarRepository.anular(id, infoAutor, motivo.trim());
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    return await this.cicloEscolarRepository.obtenerHistorialAnulacion(id);
  }

  async obtenerHistorialFechaFin(id: number): Promise<HistorialFechaFinCiclo[]> {
    if (!id) {
      throw new Error('El id del ciclo escolar es requerido');
    }
    const cicloExistente = await this.cicloEscolarRepository.obtenerCicloPorId(id);
    if (!cicloExistente) {
      throw new Error('Ciclo escolar no encontrado');
    }
    return await this.cicloEscolarRepository.obtenerHistorialFechaFin(id);
  }
}
