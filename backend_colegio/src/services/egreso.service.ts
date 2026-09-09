import { EgresoServiceInterface } from './interfaces/egreso.service.interface';
import { EgresoRepository } from './repositories/egreso.repository';
import { TipoEgresoRepository } from './repositories/tipoEgreso.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Egreso } from './repositories/domain/egreso';

export class EgresoService implements EgresoServiceInterface {
  constructor(
    private egresoRepository: EgresoRepository,
    private tipoEgresoRepository: TipoEgresoRepository,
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

  async crearEgreso(egreso: Egreso): Promise<number> {
    if (!egreso.id_tipo_egreso) {
      throw new Error('El tipo de egreso es requerido');
    }
    if (!egreso.fecha) {
      throw new Error('La fecha del egreso es requerida');
    }
    if (!egreso.monto || egreso.monto <= 0) {
      throw new Error('El monto del egreso debe ser mayor a cero');
    }

    const tipoEgreso = await this.tipoEgresoRepository.obtenerTipoEgresoPorId(egreso.id_tipo_egreso);
    if (!tipoEgreso || tipoEgreso.estado !== 'activo') {
      throw new Error('El tipo de egreso seleccionado no existe o no está activo');
    }

    const cicloActivo = await this.obtenerCicloActivo();

    return await this.egresoRepository.crearEgreso({
      id_tipo_egreso: egreso.id_tipo_egreso,
      id_ciclo: cicloActivo.id_ciclo as number,
      fecha: egreso.fecha,
      descripcion: egreso.descripcion,
      monto: egreso.monto,
    } as Egreso);
  }

  async obtenerEgresos(): Promise<Egreso[]> {
    return await this.egresoRepository.obtenerEgresos();
  }

  async obtenerEgresoPorId(id: number): Promise<Egreso | null> {
    if (!id) {
      throw new Error('El id del egreso es requerido');
    }
    return await this.egresoRepository.obtenerEgresoPorId(id);
  }

  async anularEgreso(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del egreso es requerido');
    }
    const egresoExistente = await this.egresoRepository.obtenerEgresoPorId(id);
    if (!egresoExistente) {
      throw new Error('Egreso no encontrado');
    }
    if (egresoExistente.estado !== 'activo') {
      throw new Error('Este egreso ya fue anulado.');
    }
    await this.egresoRepository.anularEgreso(id);
  }
}
