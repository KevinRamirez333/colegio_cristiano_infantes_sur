import { ExistenciaUniformeServiceInterface } from './interfaces/existenciaUniforme.service.interface';
import { ExistenciaUniformeRepository } from './repositories/existenciaUniforme.repository';
import { UniformeRepository } from './repositories/uniforme.repository';
import { TallaRepository } from './repositories/talla.repository';
import { ExistenciaUniforme } from './repositories/domain/existenciaUniforme';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { TIPOS_MOVIMIENTO_EXISTENCIA, TipoMovimientoExistencia } from './repositories/domain/movimientoExistencia';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

export class ExistenciaUniformeService implements ExistenciaUniformeServiceInterface {
  constructor(
    private existenciaUniformeRepository: ExistenciaUniformeRepository,
    private uniformeRepository: UniformeRepository,
    private tallaRepository: TallaRepository,
  ) {}

  private validarExistencias(existencias: number | undefined | null): number {
    if (existencias === undefined || existencias === null) {
      throw new Error('Las existencias son requeridas');
    }
    if (!Number.isInteger(existencias) || existencias < 0) {
      throw new Error('Las existencias deben ser un número entero mayor o igual a 0');
    }
    return existencias;
  }

  async crearExistencia(existencia: ExistenciaUniforme, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!existencia.id_uniforme) {
      throw new Error('El uniforme es requerido');
    }
    if (!existencia.id_talla) {
      throw new Error('La talla es requerida');
    }
    const existencias = this.validarExistencias(existencia.existencias);

    const uniforme = await this.uniformeRepository.obtenerUniformePorId(existencia.id_uniforme);
    if (!uniforme || uniforme.estado !== 'activo') {
      throw new Error('El uniforme seleccionado no existe o no está activo');
    }
    const talla = await this.tallaRepository.obtenerTallaPorId(existencia.id_talla);
    if (!talla || talla.estado !== 'activo') {
      throw new Error('La talla seleccionada no existe o no está activa');
    }
    const existente = await this.existenciaUniformeRepository.obtenerExistenciaPorUniformeYTalla(
      existencia.id_uniforme,
      existencia.id_talla,
    );
    if (existente) {
      throw new Error(
        existente.estado === 'activo'
          ? 'Ese uniforme ya tiene registrada esa talla'
          : 'Ese uniforme ya tiene registrada esa talla pero está inactiva; reactívala en lugar de crearla de nuevo',
      );
    }
    return await this.existenciaUniformeRepository.crearExistencia(
      {
        id_uniforme: existencia.id_uniforme,
        id_talla: existencia.id_talla,
        existencias,
      },
      infoAutor,
    );
  }
  async obtenerExistencias(): Promise<ExistenciaUniforme[]> {
    return await this.existenciaUniformeRepository.obtenerExistencias();
  }
  async obtenerExistenciaPorId(id: number): Promise<ExistenciaUniforme | null> {
    if (!id) {
      throw new Error('El id de la existencia es requerido');
    }
    return await this.existenciaUniformeRepository.obtenerExistenciaPorId(id);
  }
  // Las existencias solo cambian con movimientos de entrada o salida, siempre con motivo: el uniforme
  // y la talla identifican la fila y los pagos ya registrados dependen de ellos.
  async registrarMovimiento(
    id: number,
    tipo: TipoMovimientoExistencia,
    cantidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    if (!id) {
      throw new Error('El id de la existencia es requerido');
    }
    if (!TIPOS_MOVIMIENTO_EXISTENCIA.includes(tipo)) {
      throw new Error('El tipo de movimiento debe ser entrada o salida');
    }
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error('La cantidad debe ser un número entero mayor a 0');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo del movimiento de existencias');
    const existente = await this.existenciaUniformeRepository.obtenerExistenciaPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Existencia no encontrada');
    }
    await this.existenciaUniformeRepository.registrarMovimiento(id, tipo, cantidad, infoAutor, motivoLimpio);
  }
  async activarExistencia(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la existencia es requerido');
    }
    const existente = await this.existenciaUniformeRepository.obtenerExistenciaPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Existencia no encontrada');
    }
    await this.existenciaUniformeRepository.activarExistencia(id, infoAutor);
  }
  async desactivarExistencia(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la existencia es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la talla del uniforme');
    const existente = await this.existenciaUniformeRepository.obtenerExistenciaPorId(id);
    if (!existente) {
      throw new ErrorNoEncontrado('Existencia no encontrada');
    }
    if (await this.existenciaUniformeRepository.existenciaTuvoVentas(id)) {
      throw new ErrorConflicto('No se puede desactivar una talla de un uniforme que ya tuvo ventas');
    }
    await this.existenciaUniformeRepository.desactivarExistencia(id, infoAutor, motivoLimpio);
  }
}
