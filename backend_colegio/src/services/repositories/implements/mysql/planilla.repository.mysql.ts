import { EmpleadoParaPlanilla, PlanillaRepository } from '../../planilla.repository';
import { Planilla } from '../../domain/planilla';
import { DetallePlanilla } from '../../domain/detallePlanilla';
import { HistorialAnulacion } from '../../domain/historialAnulacion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeAnulacion } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { NOMBRES_MESES } from '../../../../common/utils/nombresMeses';
import { ErrorConflicto } from '../../../../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

// El año no se guarda en planillas (sería redundante con id_ciclo): se obtiene
// con JOIN a ciclo_escolar, mismo patrón que egresos/pagos_actividades/etc.
const QUERY_CABECERA = `SELECT p.id_planilla, p.id_ciclo, p.mes, p.fecha_pago,
  CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
  c.anio AS ciclo_anio
  FROM planillas p
  INNER JOIN ciclo_escolar c ON c.id_ciclo = p.id_ciclo`;

// Una sola definición del texto de la bitácora para que la creación y la anulación de la
// misma planilla se lean igual. Ej.: "Planilla de Marzo 2026 - Q12500.00".
function describirPlanilla(mes: number, anio: number, totalLiquido: number): string {
  return `Planilla de ${NOMBRES_MESES[mes - 1] ?? `Mes ${mes}`} ${anio} - Q${totalLiquido.toFixed(2)}`;
}

export class PlanillaRepositoryMySQL implements PlanillaRepository {
  async crearConDetalle(
    planilla: Planilla,
    empleados: EmpleadoParaPlanilla[],
    infoAutor: InfoAutorBitacora,
  ): Promise<number> {
    try {
      return await ejecutarEnTransaccion(async (conexion) => {
        // Los meses se generan en orden: enero primero y luego siempre el siguiente al de la última
        // planilla activa del ciclo. Si se anula la última, su mes vuelve a ser el siguiente. El
        // índice único (ciclo, mes) solo entre activas queda como respaldo ante dos usuarios a la vez.
        const [ultima]: any = await conexion.query(
          'select max(mes) as ultimo_mes from planillas where id_ciclo = ? and estado = 1 for update',
          [planilla.id_ciclo],
        );
        const mesSiguiente = Number(ultima[0].ultimo_mes ?? 0) + 1;
        if (mesSiguiente > 12) {
          throw new ErrorConflicto('Ya se generaron las planillas de todos los meses de este ciclo');
        }
        if (Number(planilla.mes) !== mesSiguiente) {
          throw new Error(
            mesSiguiente === 1
              ? 'La primera planilla del ciclo debe ser la de Enero'
              : `Las planillas se generan en orden: la siguiente de este ciclo es la de ${NOMBRES_MESES[mesSiguiente - 1]}`,
          );
        }

        const [resultado]: any = await conexion.query(
          'insert into planillas (id_ciclo, mes, fecha_pago) values (?, ?, ?)',
          [planilla.id_ciclo, planilla.mes, planilla.fecha_pago],
        );
        const idPlanilla = resultado.insertId as number;

        const [ciclos]: any = await conexion.query('select anio from ciclo_escolar where id_ciclo = ?', [
          planilla.id_ciclo,
        ]);
        const anio = Number(ciclos[0].anio);

        let totalBase = 0;
        let totalAdelantos = 0;
        let totalLiquido = 0;
        // Un texto por adelanto tocado: queda dentro de la entrada de la planilla.
        const adelantosDescontados: string[] = [];

        for (const empleado of empleados) {
          const salarioBase = Number(empleado.salario_base);
          // FOR UPDATE: si otra planilla o un adelanto se está procesando al mismo tiempo, esta
          // transacción espera, así el saldo que se lee es el definitivo.
          const [pendientes]: any = await conexion.query(
            `select id_adelanto, saldo_pendiente from adelantos
             where id_empleado = ? and estado = 'pendiente'
             order by fecha asc for update`,
            [empleado.id_empleado],
          );

          let salarioDisponible = salarioBase;
          let totalDescontado = 0;
          for (const adelanto of pendientes) {
            if (salarioDisponible <= 0) {
              break;
            }
            const saldoAnterior = Number(adelanto.saldo_pendiente);
            const montoADescontar = Math.min(saldoAnterior, salarioDisponible);
            const nuevoSaldo = saldoAnterior - montoADescontar;
            const nuevoEstado = nuevoSaldo <= 0 ? 'descontado' : 'pendiente';
            await conexion.query('update adelantos set saldo_pendiente = ?, estado = ? where id_adelanto = ?', [
              nuevoSaldo,
              nuevoEstado,
              adelanto.id_adelanto,
            ]);
            // Desglose por adelanto: es lo que permite revertir el descuento al anular la planilla.
            if (montoADescontar > 0) {
              await conexion.query(
                'insert into planilla_adelanto (id_planilla, id_adelanto, monto_descontado) values (?, ?, ?)',
                [idPlanilla, adelanto.id_adelanto, montoADescontar],
              );
            }
            adelantosDescontados.push(
              `${empleado.nombre} ${empleado.apellido} - Adelanto No. ${adelanto.id_adelanto}: ` +
                `saldo Q${saldoAnterior.toFixed(2)} a Q${nuevoSaldo.toFixed(2)} (${nuevoEstado})`,
            );
            totalDescontado += montoADescontar;
            salarioDisponible -= montoADescontar;
          }

          const salarioLiquido = salarioBase - totalDescontado;
          await conexion.query(
            `insert into detalle_planilla
              (id_planilla, id_empleado, salario_base, adelantos, salario_liquido)
              values (?, ?, ?, ?, ?)`,
            [idPlanilla, empleado.id_empleado, salarioBase, totalDescontado, salarioLiquido],
          );
          totalBase += salarioBase;
          totalAdelantos += totalDescontado;
          totalLiquido += salarioLiquido;
        }

        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.PLANILLAS,
          registro_id: idPlanilla,
          descripcion_resumen: describirPlanilla(Number(planilla.mes), anio, totalLiquido),
          proceso: PROCESOS_BITACORA.PLANILLAS,
          accion: 'INSERT',
          datos_nuevos: {
            mes: NOMBRES_MESES[Number(planilla.mes) - 1] ?? planilla.mes,
            ciclo: anio,
            fecha_pago: planilla.fecha_pago,
            cantidad_empleados: empleados.length,
            total_salario_base: totalBase,
            total_adelantos_descontados: totalAdelantos,
            total_salario_liquido: totalLiquido,
            adelantos_descontados: adelantosDescontados,
          },
        });

        return idPlanilla;
      });
    } catch (error: any) {
      if (error?.code === 'ER_DUP_ENTRY') {
        throw new ErrorConflicto('Ya existe una planilla activa para ese mes y ciclo');
      }
      throw error;
    }
  }
  async obtenerPlanillasPorCiclo(idCiclo: number): Promise<Planilla[]> {
    const query = `${QUERY_CABECERA} WHERE p.id_ciclo = ?`;
    const [rows]: any = await connector.query(query, [idCiclo]);
    return rows;
  }
  async obtenerPlanillaPorId(id: number): Promise<Planilla | null> {
    const query = `${QUERY_CABECERA} WHERE p.id_planilla = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Planilla;
  }
  async obtenerDetallePorPlanilla(idPlanilla: number): Promise<DetallePlanilla[]> {
    const query = `SELECT
      dp.id_detalle, dp.id_planilla, dp.id_empleado, dp.salario_base, dp.adelantos, dp.salario_liquido,
      e.nombre, e.apellido
      FROM detalle_planilla dp
      INNER JOIN empleados e ON dp.id_empleado = e.id_empleado
      WHERE dp.id_planilla = ?`;
    const [rows]: any = await connector.query(query, [idPlanilla]);
    return rows;
  }
  // La anulación no se puede deshacer. El FOR UPDATE hace que, si dos usuarios anulan la misma
  // planilla a la vez, el segundo espere y encuentre que ya está anulada.
  // Solo se anula la ÚLTIMA planilla activa del ciclo: los descuentos de las siguientes se
  // calcularon sobre los saldos que dejó esta, y revertirla en desorden dejaría saldos inconsistentes.
  // Al anular se devuelven a cada adelanto los montos descontados (tabla planilla_adelanto).
  async anular(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [filas]: any = await conexion.query(
        `select p.id_ciclo, p.mes, p.estado, c.anio,
           (select coalesce(sum(dp.salario_liquido), 0) from detalle_planilla dp where dp.id_planilla = p.id_planilla) as total_liquido,
           (select coalesce(sum(dp.adelantos), 0) from detalle_planilla dp where dp.id_planilla = p.id_planilla) as total_adelantos
         from planillas p
         inner join ciclo_escolar c on c.id_ciclo = p.id_ciclo
         where p.id_planilla = ? for update`,
        [id],
      );
      if (filas.length === 0) {
        throw new ErrorNoEncontrado('Planilla no encontrada');
      }
      const planilla = filas[0];
      if (!planilla.estado) {
        throw new ErrorConflicto('La planilla ya está anulada');
      }

      const [posteriores]: any = await conexion.query(
        `select mes from planillas
         where id_ciclo = ? and estado = 1 and id_planilla > ?
         order by id_planilla desc limit 1 for update`,
        [planilla.id_ciclo, id],
      );
      if (posteriores.length > 0) {
        const mesUltima = Number(posteriores[0].mes);
        throw new Error(
          `Solo se puede anular la última planilla activa del ciclo. Primero anula la de ${NOMBRES_MESES[mesUltima - 1] ?? `Mes ${mesUltima}`}`,
        );
      }

      const [descuentos]: any = await conexion.query(
        `select pa.id_adelanto, pa.monto_descontado, a.saldo_pendiente, a.estado, e.nombre, e.apellido
         from planilla_adelanto pa
         inner join adelantos a on a.id_adelanto = pa.id_adelanto
         inner join empleados e on e.id_empleado = a.id_empleado
         where pa.id_planilla = ? for update`,
        [id],
      );

      const adelantosRevertidos: string[] = [];
      for (const descuento of descuentos) {
        const etiqueta = `${descuento.nombre} ${descuento.apellido} - Adelanto No. ${descuento.id_adelanto}`;
        const saldoAnterior = Number(descuento.saldo_pendiente);
        // Un adelanto anulado después de descontarse no vuelve a deber nada.
        if (descuento.estado === 'anulado') {
          adelantosRevertidos.push(`${etiqueta}: no se revierte porque el adelanto está anulado`);
          continue;
        }
        const nuevoSaldo = saldoAnterior + Number(descuento.monto_descontado);
        await conexion.query("update adelantos set saldo_pendiente = ?, estado = 'pendiente' where id_adelanto = ?", [
          nuevoSaldo,
          descuento.id_adelanto,
        ]);
        adelantosRevertidos.push(
          `${etiqueta}: saldo Q${saldoAnterior.toFixed(2)} a Q${nuevoSaldo.toFixed(2)} (${descuento.estado} a pendiente)`,
        );
      }

      // Planilla generada antes de existir planilla_adelanto: descontó adelantos pero no quedó
      // el desglose, así que no se puede revertir con exactitud. Se deja constancia.
      const sinDesglose = descuentos.length === 0 && Number(planilla.total_adelantos) > 0;

      await conexion.query('update planillas set estado = 0 where id_planilla = ?', [id]);

      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PLANILLAS,
        registro_id: id,
        descripcion_resumen: describirPlanilla(Number(planilla.mes), Number(planilla.anio), Number(planilla.total_liquido)),
        proceso: PROCESOS_BITACORA.PLANILLAS,
        accion: 'ANULACION',
        motivo,
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: {
          estado: 'inactivo',
          ...(adelantosRevertidos.length > 0 && { adelantos_revertidos: adelantosRevertidos }),
          ...(sinDesglose && {
            nota: 'Planilla anterior al registro de descuentos: no se revirtieron los descuentos a los adelantos',
          }),
        },
      });
    });
  }
  async obtenerHistorialAnulacion(idPlanilla: number): Promise<HistorialAnulacion[]> {
    return await obtenerHistorialDeAnulacion(TABLAS_BITACORA.PLANILLAS, idPlanilla);
  }
  async obtenerPlanillasParaReporte(
    meses: number[],
    idCiclo: number,
  ): Promise<(Planilla & { detalle: DetallePlanilla[] })[]> {
    const queryCabecera = `${QUERY_CABECERA}
      WHERE p.estado = 1 AND p.id_ciclo = ? AND p.mes IN (?)
      ORDER BY p.mes ASC, p.id_planilla ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, meses]);
    if (cabeceras.length === 0) {
      return [];
    }

    const idsPlanilla = cabeceras.map((cabecera: Planilla) => cabecera.id_planilla);
    const queryDetalle = `SELECT
      dp.id_detalle, dp.id_planilla, dp.id_empleado, dp.salario_base, dp.adelantos, dp.salario_liquido,
      e.nombre, e.apellido
      FROM detalle_planilla dp
      INNER JOIN empleados e ON dp.id_empleado = e.id_empleado
      WHERE dp.id_planilla IN (?)
      ORDER BY e.nombre, e.apellido`;
    const [detalle]: any = await connector.query(queryDetalle, [idsPlanilla]);

    const detallePorPlanilla = new Map<number, DetallePlanilla[]>();
    for (const linea of detalle as DetallePlanilla[]) {
      const idPlanilla = linea.id_planilla as number;
      const lineasDePlanilla = detallePorPlanilla.get(idPlanilla) ?? [];
      lineasDePlanilla.push(linea);
      detallePorPlanilla.set(idPlanilla, lineasDePlanilla);
    }

    return cabeceras.map((cabecera: Planilla) => ({
      ...cabecera,
      detalle: detallePorPlanilla.get(cabecera.id_planilla as number) ?? [],
    }));
  }
}
