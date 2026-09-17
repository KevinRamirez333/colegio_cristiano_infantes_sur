import { PlanillaRepository } from '../../planilla.repository';
import { Planilla } from '../../domain/planilla';
import { DetallePlanilla } from '../../domain/detallePlanilla';
import connector from '../../../../common/persistence/persistence.mysql';

export class PlanillaRepositoryMySQL implements PlanillaRepository {
  async crear(planilla: Planilla): Promise<number> {
    const query = 'insert into planillas (id_ciclo, mes, anio, fecha_pago) values (?, ?, ?, ?)';
    const values = [planilla.id_ciclo, planilla.mes, planilla.anio, planilla.fecha_pago];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async crearDetalle(detalle: DetallePlanilla): Promise<number> {
    const query = `insert into detalle_planilla
      (id_planilla, id_empleado, salario_base, adelantos, salario_liquido)
      values (?, ?, ?, ?, ?)`;
    const values = [
      detalle.id_planilla,
      detalle.id_empleado,
      detalle.salario_base,
      detalle.adelantos,
      detalle.salario_liquido,
    ];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async obtenerPlanillas(): Promise<Planilla[]> {
    const query = `SELECT id_planilla, id_ciclo, mes, anio, fecha_pago,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM planillas`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerPlanillaPorId(id: number): Promise<Planilla | null> {
    const query = `SELECT id_planilla, id_ciclo, mes, anio, fecha_pago,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM planillas WHERE id_planilla = ?`;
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
  async activarPlanilla(id: number): Promise<void> {
    const query = 'update planillas set estado = 1 where id_planilla = ?';
    await connector.query(query, [id]);
  }
  async desactivarPlanilla(id: number): Promise<void> {
    const query = 'update planillas set estado = 0 where id_planilla = ?';
    await connector.query(query, [id]);
  }
  async obtenerPlanillasParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<(Planilla & { detalle: DetallePlanilla[] })[]> {
    const queryCabecera = `SELECT id_planilla, id_ciclo, mes, anio, fecha_pago,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM planillas
      WHERE estado = 1 AND id_ciclo = ? AND fecha_pago BETWEEN ? AND ?
      ORDER BY fecha_pago ASC, id_planilla ASC`;
    const [cabeceras]: any = await connector.query(queryCabecera, [idCiclo, fechaInicio, fechaFin]);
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
