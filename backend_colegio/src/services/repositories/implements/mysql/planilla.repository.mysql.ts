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
}
