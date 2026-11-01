import { TallaServiceInterface } from './interfaces/talla.service.interface';
import { TallaRepository } from './repositories/talla.repository';
import { Talla } from './repositories/domain/talla';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

const LONGITUD_MAXIMA_TALLA = 8;

// A diferencia de otros catálogos, el nombre de la talla se guarda tal cual (solo con
// trim): 'S', 'XL' o 'Única' no deben pasar a minúsculas. La unicidad no distingue
// mayúsculas porque lo resuelve la collation de MySQL.
export class TallaService implements TallaServiceInterface {
  constructor(private tallaRepository: TallaRepository) {}

  async crearTalla(talla: Talla, infoAutor: InfoAutorBitacora): Promise<number> {
    const nombre = (talla.nombre ?? '').trim();
    if (!nombre) {
      throw new Error('El nombre de la talla es requerido');
    }
    if (nombre.length > LONGITUD_MAXIMA_TALLA) {
      throw new Error(`El nombre de la talla no puede tener más de ${LONGITUD_MAXIMA_TALLA} caracteres`);
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorNombre(nombre);
    if (tallaExistente) {
      throw new ErrorConflicto('Ya existe una talla con ese nombre');
    }
    return await this.tallaRepository.crearTalla({ ...talla, nombre }, infoAutor);
  }
  async obtenerTallas(): Promise<Talla[]> {
    return await this.tallaRepository.obtenerTallas();
  }
  async obtenerTallaPorId(id: number): Promise<Talla | null> {
    if (!id) {
      throw new Error('El id de la talla es requerido');
    }
    return await this.tallaRepository.obtenerTallaPorId(id);
  }
  async actualizarTalla(id: number, talla: Talla, infoAutor: InfoAutorBitacora): Promise<void> {
    const nombre = (talla.nombre ?? '').trim();
    if (!id || !nombre) {
      throw new Error('Faltan datos para actualizar la talla');
    }
    if (nombre.length > LONGITUD_MAXIMA_TALLA) {
      throw new Error(`El nombre de la talla no puede tener más de ${LONGITUD_MAXIMA_TALLA} caracteres`);
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorId(id);
    if (!tallaExistente) {
      throw new ErrorNoEncontrado('Talla no encontrada');
    }
    const tallaConMismoNombre = await this.tallaRepository.obtenerTallaPorNombre(nombre);
    if (tallaConMismoNombre && tallaConMismoNombre.id_talla !== id) {
      throw new ErrorConflicto('Ya existe una talla con ese nombre');
    }
    // Renombrar una talla con ventas cambiaría lo que dicen los pagos históricos.
    if (tallaExistente.nombre !== nombre && (await this.tallaRepository.tallaTuvoVentas(id))) {
      throw new ErrorConflicto('No se puede renombrar una talla que ya tuvo ventas');
    }
    await this.tallaRepository.actualizarTalla(id, { ...talla, nombre }, infoAutor);
  }
  async activarTalla(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la talla es requerido');
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorId(id);
    if (!tallaExistente) {
      throw new ErrorNoEncontrado('Talla no encontrada');
    }
    await this.tallaRepository.activarTalla(id, infoAutor);
  }
  async desactivarTalla(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la talla es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar la talla');
    const tallaExistente = await this.tallaRepository.obtenerTallaPorId(id);
    if (!tallaExistente) {
      throw new ErrorNoEncontrado('Talla no encontrada');
    }
    if (await this.tallaRepository.tallaTuvoVentas(id)) {
      throw new ErrorConflicto('No se puede desactivar una talla que ya tuvo ventas');
    }
    await this.tallaRepository.desactivarTalla(id, infoAutor, motivoLimpio);
  }
}
