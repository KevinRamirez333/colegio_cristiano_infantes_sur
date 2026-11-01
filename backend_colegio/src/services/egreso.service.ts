import { EgresoServiceInterface } from './interfaces/egreso.service.interface';
import { DatosReporteEgresos } from './interfaces/reportes/reportesFinancieros/reportesEgresos/egresos/datosReporteEgresos';
import { ResumenTipoEgresoReporte } from './interfaces/reportes/reportesFinancieros/reportesEgresos/egresos/resumenTipoEgresoReporte';
import { EgresoRepository } from './repositories/egreso.repository';
import { TipoEgresoRepository } from './repositories/tipoEgreso.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { Egreso } from './repositories/domain/egreso';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarMotivoAnulacion } from '../common/utils/validarMotivoAnulacion';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';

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

  async crearEgreso(egreso: Egreso, infoAutor: InfoAutorBitacora): Promise<number> {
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

    return await this.egresoRepository.crearEgreso(
      {
        id_tipo_egreso: egreso.id_tipo_egreso,
        id_ciclo: cicloActivo.id_ciclo as number,
        fecha: egreso.fecha,
        descripcion: egreso.descripcion,
        monto: egreso.monto,
      } as Egreso,
      infoAutor,
    );
  }

  async obtenerEgresos(): Promise<Egreso[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.egresoRepository.obtenerEgresosPorCiclo(cicloActivo.id_ciclo as number);
  }

  async obtenerEgresoPorId(id: number): Promise<Egreso | null> {
    if (!id) {
      throw new Error('El id del egreso es requerido');
    }
    return await this.egresoRepository.obtenerEgresoPorId(id);
  }

  async anularEgreso(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del egreso es requerido');
    }
    const motivoLimpio = validarMotivoAnulacion(motivo);
    const egresoExistente = await this.egresoRepository.obtenerEgresoPorId(id);
    if (!egresoExistente) {
      throw new ErrorNoEncontrado('Egreso no encontrado');
    }
    if (egresoExistente.estado !== 'activo') {
      throw new ErrorConflicto('Este egreso ya fue anulado.');
    }
    await this.egresoRepository.anularEgreso(id, infoAutor, motivoLimpio);
  }

  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id del egreso es requerido');
    }
    const egresoExistente = await this.egresoRepository.obtenerEgresoPorId(id);
    if (!egresoExistente) {
      throw new ErrorNoEncontrado('Egreso no encontrado');
    }
    return await this.egresoRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteEgresos> {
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

    const egresos = await this.egresoRepository.obtenerEgresosParaReporte(fechaInicio, fechaFin, idCiclo);

    const resumenPorTipo = new Map<string, ResumenTipoEgresoReporte>();
    for (const egreso of egresos) {
      const nombre = egreso.tipo_egreso ?? 'Egreso';
      const precio = Number(egreso.monto ?? 0);
      const acumulado = resumenPorTipo.get(nombre) ?? { nombre, precio, monto: 0 };
      acumulado.monto += Number(egreso.monto ?? 0);
      resumenPorTipo.set(nombre, acumulado);
    }

    const totalGeneral = egresos.reduce((acumulado, egreso) => acumulado + Number(egreso.monto ?? 0), 0);

    return {
      egresos,
      resumenPorTipo: Array.from(resumenPorTipo.values()),
      cantidadEgresos: egresos.length,
      totalGeneral,
      ciclo,
    };
  }
}
