import { DashboardServiceInterface } from './interfaces/dashboard.service.interface';
import { DatosDashboard } from './interfaces/dashboard/datosDashboard';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { ActividadRepository } from './repositories/actividad.repository';
import { PagoMensualidadRepository } from './repositories/pagoMensualidad.repository';
import { DashboardRepository, ResumenMes } from './repositories/dashboard.repository';
import { mesesDelCiclo } from '../common/utils/mesesDelCiclo';

// TTL del caché en memoria: el Dashboard agrega varias consultas pesadas (series
// mensuales, conteos, morosidad), así que en vez de recalcular todo cada vez que alguien
// abre la pantalla, se recalcula como máximo una vez cada 5 minutos. `cache` vive a nivel
// de módulo (no como propiedad de la clase) porque DashboardService se registra `.scoped()`
// en el contenedor (ver container.ts): awilix crea una instancia nueva por request, así
// que un campo de instancia se perdería en cada llamada; una variable de módulo, en
// cambio, persiste mientras el proceso de Node siga corriendo.
const CINCO_MINUTOS_EN_MS = 5 * 60 * 1000;
let datosEnCache: { datos: DatosDashboard; expiraEn: number } | null = null;

// Dado (mes, año) devuelve el mes calendario inmediatamente anterior, con el
// "diciembre del año anterior" cuando el mes actual es enero.
function mesAnterior(mes: number, anio: number): { mes: number; anio: number } {
  return mes === 1 ? { mes: 12, anio: anio - 1 } : { mes: mes - 1, anio };
}

export class DashboardService implements DashboardServiceInterface {
  constructor(
    private cicloEscolarRepository: CicloEscolarRepository,
    private catedraticoRepository: CatedraticoRepository,
    private actividadRepository: ActividadRepository,
    private pagoMensualidadRepository: PagoMensualidadRepository,
    private dashboardRepository: DashboardRepository,
  ) {}

  async obtenerDatos(): Promise<DatosDashboard> {
    if (datosEnCache && datosEnCache.expiraEn > Date.now()) {
      return datosEnCache.datos;
    }
    const datos = await this.construirDatos();
    datosEnCache = { datos, expiraEn: Date.now() + CINCO_MINUTOS_EN_MS };
    return datos;
  }

  // Ingresos y egresos de un mes puntual del ciclo activo (selector de mes del
  // Dashboard). No usa el caché: es una consulta liviana de un solo mes. El selector
  // ofrece los meses del ciclo más los meses reales con movimientos (ver
  // dashboard.repository.mysql.ts -> obtenerIngresosEgresosPorMes), así que aquí solo se
  // valida que mes y año sean válidos: la consulta ya se limita al ciclo activo por id_ciclo.
  async obtenerResumenMensual(mes: number, anio: number): Promise<ResumenMes> {
    if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
      throw new Error('El mes indicado no es válido');
    }
    if (!Number.isInteger(anio) || anio < 1000 || anio > 9999) {
      throw new Error('El año indicado no es válido');
    }
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return await this.dashboardRepository.obtenerResumenDeMes(cicloActivo.id_ciclo as number, mes, anio);
  }

  private async construirDatos(): Promise<DatosDashboard> {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    const idCiclo = cicloActivo.id_ciclo as number;

    const [catedraticos, alumnosPorNivel, ingresosEgresosPorMes, pagosDelDia, actividades, rangoCiclo, fechaActual] =
      await Promise.all([
        this.catedraticoRepository.obtenerCatedraticos(),
        this.dashboardRepository.obtenerAlumnosPorNivel(idCiclo),
        this.dashboardRepository.obtenerIngresosEgresosPorMes(idCiclo),
        this.dashboardRepository.obtenerPagosDelDia(idCiclo),
        this.actividadRepository.obtenerActividadesPorCiclo(idCiclo),
        this.dashboardRepository.obtenerRangoCiclo(idCiclo),
        this.dashboardRepository.obtenerFechaActual(),
      ]);

    // La serie puede incluir meses de otro año (cobros de diciembre del año anterior), así
    // que el mes en curso se ubica por mes y año.
    const mesEnCurso = ingresosEgresosPorMes.find(
      (fila) => fila.mes === fechaActual.mes && fila.anio === fechaActual.anio,
    );

    const { mes: mesPrevio, anio: anioPrevio } = mesAnterior(fechaActual.mes, fechaActual.anio);
    const mesesDelCicloActivo = rangoCiclo ? mesesDelCiclo(rangoCiclo.fecha_inicio, rangoCiclo.fecha_fin) : [];
    const mesPrevioDentroDelCiclo = mesesDelCicloActivo.some((m) => m.mes === mesPrevio && m.anio === anioPrevio);

    const alumnosMorosos = mesPrevioDentroDelCiclo
      ? (
          await this.pagoMensualidadRepository.obtenerControlMensualidades(idCiclo, mesPrevio, null, null)
        ).filter((fila) => fila.estado === 'pendiente')
      : [];

    const actividadesProximas = actividades
      .filter((actividad) => actividad.estado === 'activa')
      .sort((a, b) => {
        const fechaA = a.fecha_actividad ? new Date(a.fecha_actividad).getTime() : Infinity;
        const fechaB = b.fecha_actividad ? new Date(b.fecha_actividad).getTime() : Infinity;
        return fechaA - fechaB;
      })
      .slice(0, 5);

    return {
      ciclo: {
        id_ciclo: idCiclo,
        anio: cicloActivo.anio,
        descripcion: cicloActivo.descripcion ?? null,
      },
      estudiantesActivos: alumnosPorNivel.reduce((total, fila) => total + fila.cantidad, 0),
      docentesActivos: catedraticos.filter((catedratico) => catedratico.estado === 'activo').length,
      mesActual: fechaActual.mes,
      anioActual: fechaActual.anio,
      ingresosMes: mesEnCurso?.ingresos ?? 0,
      egresosMes: mesEnCurso?.egresos ?? 0,
      ingresosEgresosPorMes,
      alumnosPorNivel,
      morosidad: {
        mes: mesPrevio,
        anio: anioPrevio,
        alumnos: alumnosMorosos.map((fila) => ({
          alumno: fila.alumno,
          grado: fila.grado,
          seccion: fila.seccion,
        })),
      },
      pagosDelDia,
      actividadesProximas: actividadesProximas.map((actividad) => ({
        id_actividad: actividad.id_actividad as number,
        nombre: actividad.nombre,
        fecha_actividad: actividad.fecha_actividad ?? null,
        hora_inicio: actividad.hora_inicio ?? null,
      })),
    };
  }
}
