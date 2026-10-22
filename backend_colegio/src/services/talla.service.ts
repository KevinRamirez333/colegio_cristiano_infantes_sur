import { TallaServiceInterface } from './interfaces/talla.service.interface';
import { TallaRepository } from './repositories/talla.repository';
import { Talla } from './repositories/domain/talla';

const LONGITUD_MAXIMA_TALLA = 8;

// A diferencia de otros catálogos, el nombre de la talla se guarda tal cual (solo con
// trim): 'S', 'XL' o 'Única' no deben pasar a minúsculas. La unicidad no distingue
// mayúsculas porque lo resuelve la collation de MySQL.
export class TallaService implements TallaServiceInterface {
  constructor(private tallaRepository: TallaRepository) {}

  async crearTalla(talla: Talla): Promise<number> {
    const nombre = (talla.nombre ?? '').trim();
    if (!nombre) {
      throw new Error('El nombre de la talla es requerido');
    }
    if (nombre.length > LONGITUD_MAXIMA_TALLA) {
      throw new Error(`El nombre de la talla no puede tener más de ${LONGITUD_MAXIMA_TALLA} caracteres`);
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorNombre(nombre);
    if (tallaExistente) {
      throw new Error('Ya existe una talla con ese nombre');
    }
    return await this.tallaRepository.crearTalla({ ...talla, nombre });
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
  async actualizarTalla(id: number, talla: Talla): Promise<void> {
    const nombre = (talla.nombre ?? '').trim();
    if (!id || !nombre) {
      throw new Error('Faltan datos para actualizar la talla');
    }
    if (nombre.length > LONGITUD_MAXIMA_TALLA) {
      throw new Error(`El nombre de la talla no puede tener más de ${LONGITUD_MAXIMA_TALLA} caracteres`);
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorId(id);
    if (!tallaExistente) {
      throw new Error('Talla no encontrada');
    }
    const tallaConMismoNombre = await this.tallaRepository.obtenerTallaPorNombre(nombre);
    if (tallaConMismoNombre && tallaConMismoNombre.id_talla !== id) {
      throw new Error('Ya existe una talla con ese nombre');
    }
    // Renombrar una talla con ventas cambiaría lo que dicen los pagos históricos.
    if (tallaExistente.nombre !== nombre && (await this.tallaRepository.tallaTuvoVentas(id))) {
      throw new Error('No se puede renombrar una talla que ya tuvo ventas');
    }
    await this.tallaRepository.actualizarTalla(id, { ...talla, nombre });
  }
  async activarTalla(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la talla es requerido');
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorId(id);
    if (!tallaExistente) {
      throw new Error('Talla no encontrada');
    }
    await this.tallaRepository.activarTalla(id);
  }
  async desactivarTalla(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la talla es requerido');
    }
    const tallaExistente = await this.tallaRepository.obtenerTallaPorId(id);
    if (!tallaExistente) {
      throw new Error('Talla no encontrada');
    }
    if (await this.tallaRepository.tallaTuvoVentas(id)) {
      throw new Error('No se puede desactivar una talla que ya tuvo ventas');
    }
    await this.tallaRepository.desactivarTalla(id);
  }
}
