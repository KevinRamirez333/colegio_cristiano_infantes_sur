import { BitacoraServiceInterface } from './interfaces/bitacora.service.interface';
import { BitacoraRepository } from './repositories/bitacora.repository';
import { AccionBitacora, FiltrosBitacora, PaginaBitacora } from './repositories/domain/bitacora';

const ACCIONES_VALIDAS: AccionBitacora[] = ['INSERT', 'UPDATE', 'DELETE', 'ANULACION'];
const REGISTROS_POR_PAGINA_PREDETERMINADO = 25;
const REGISTROS_POR_PAGINA_MAXIMO = 100;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export class BitacoraService implements BitacoraServiceInterface {
  constructor(private bitacoraRepository: BitacoraRepository) {}

  async obtenerBitacora(
    filtros: Partial<Omit<FiltrosBitacora, 'accion'>> & { accion?: string },
  ): Promise<PaginaBitacora> {
    if (filtros.accion && !ACCIONES_VALIDAS.includes(filtros.accion as AccionBitacora)) {
      throw new Error('La acción indicada no es válida');
    }
    if (filtros.fecha_desde && !FORMATO_FECHA.test(filtros.fecha_desde)) {
      throw new Error('La fecha inicial no es válida');
    }
    if (filtros.fecha_hasta && !FORMATO_FECHA.test(filtros.fecha_hasta)) {
      throw new Error('La fecha final no es válida');
    }
    if (filtros.fecha_desde && filtros.fecha_hasta && filtros.fecha_desde > filtros.fecha_hasta) {
      throw new Error('La fecha inicial no puede ser posterior a la final');
    }

    const filtrosNormalizados: FiltrosBitacora = {
      proceso: filtros.proceso?.trim() || undefined,
      accion: (filtros.accion as AccionBitacora) || undefined,
      texto: filtros.texto?.trim() || undefined,
      fecha_desde: filtros.fecha_desde || undefined,
      fecha_hasta: filtros.fecha_hasta || undefined,
      pagina: Math.max(1, Math.floor(filtros.pagina ?? 1)),
      por_pagina: Math.min(
        REGISTROS_POR_PAGINA_MAXIMO,
        Math.max(1, Math.floor(filtros.por_pagina ?? REGISTROS_POR_PAGINA_PREDETERMINADO)),
      ),
    };

    const [registros, total, totalesPorAccion] = await Promise.all([
      this.bitacoraRepository.obtenerRegistros(filtrosNormalizados),
      this.bitacoraRepository.contarRegistros(filtrosNormalizados),
      this.bitacoraRepository.contarPorAccion(filtrosNormalizados),
    ]);

    return {
      registros,
      total,
      totales_por_accion: totalesPorAccion,
      pagina: filtrosNormalizados.pagina,
      por_pagina: filtrosNormalizados.por_pagina,
    };
  }
  async obtenerProcesos(): Promise<string[]> {
    return await this.bitacoraRepository.obtenerProcesos();
  }
}
