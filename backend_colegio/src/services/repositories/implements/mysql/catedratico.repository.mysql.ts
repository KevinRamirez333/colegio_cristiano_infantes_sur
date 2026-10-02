import { CatedraticoRepository, CatedraticoSelector } from '../../catedratico.repository';
import { Catedratico } from '../../domain/catedratico';
import connector from '../../../../common/persistence/persistence.mysql';

export class CatedraticoRepositoryMySQL implements CatedraticoRepository {
  async obtenerCatedraticos(): Promise<Catedratico[]> {
    const query = `SELECT
      e.id_empleado, e.nombre, e.apellido, e.dpi,
      t.nombre AS tipo, c.nombre AS cargo,
      CASE WHEN cat.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM empleados e
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      LEFT JOIN catedraticos cat ON cat.id_empleado = e.id_empleado
      WHERE LOWER(c.nombre) LIKE '%catedr%'`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCatedraticosSelector(): Promise<CatedraticoSelector[]> {
    const query = `SELECT e.id_empleado, e.nombre, e.apellido
      FROM empleados e
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo
      INNER JOIN catedraticos cat ON cat.id_empleado = e.id_empleado
      WHERE LOWER(c.nombre) LIKE '%catedr%' AND cat.estado = 1
      ORDER BY e.nombre, e.apellido`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCatedraticoPorEmpleado(idEmpleado: number): Promise<Catedratico | null> {
    const query = `SELECT
      c.id_empleado,
      CASE WHEN c.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      e.nombre, e.apellido, e.dpi,
      cg.nombre AS cargo, t.nombre AS tipo
      FROM catedraticos c
      INNER JOIN empleados e ON c.id_empleado = e.id_empleado
      INNER JOIN cargos cg ON e.id_cargo = cg.id_cargo
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      WHERE c.id_empleado = ?`;
    const [rows]: any = await connector.query(query, [idEmpleado]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Catedratico;
  }
  async marcarCatedratico(idEmpleado: number): Promise<void> {
    const query = `insert into catedraticos (id_empleado) values (?)
      on duplicate key update estado = 1`;
    await connector.query(query, [idEmpleado]);
  }
  async desmarcarCatedratico(idEmpleado: number): Promise<void> {
    const query = 'update catedraticos set estado = 0 where id_empleado = ?';
    await connector.query(query, [idEmpleado]);
  }
}
