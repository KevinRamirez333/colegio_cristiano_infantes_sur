import {
  EmpleadoRepository,
  FiltroEmpleadosReporte,
  FilaEmpleadoParaReporte,
  EmpleadoSelector,
} from '../../empleado.repository';
import { Empleado } from '../../domain/empleado';
import connector from '../../../../common/persistence/persistence.mysql';

export class EmpleadoRepositoryMySQL implements EmpleadoRepository {
  async crearEmpleado(empleado: Empleado): Promise<number> {
    const query = `insert into empleados
      (id_tipo, id_cargo, nombre, apellido, dpi, nit, direccion, telefono, fecha_ingreso, salario_base)
      values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const values = [
      empleado.id_tipo,
      empleado.id_cargo,
      empleado.nombre,
      empleado.apellido,
      empleado.dpi ?? null,
      empleado.nit ?? null,
      empleado.direccion,
      empleado.telefono,
      empleado.fecha_ingreso ?? null,
      empleado.salario_base,
    ];
    const [result]: any = await connector.query(query, values);
    return result.insertId;
  }
  async obtenerEmpleados(): Promise<Empleado[]> {
    const query = `SELECT
      e.id_empleado, e.id_tipo, e.id_cargo, e.nombre, e.apellido, e.dpi, e.nit,
      e.direccion, e.telefono,
      e.fecha_ingreso, e.salario_base,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      t.nombre AS tipo, c.nombre AS cargo
      FROM empleados e
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEmpleadosSelector(): Promise<EmpleadoSelector[]> {
    const query = `SELECT id_empleado, nombre, apellido
      FROM empleados
      WHERE estado = 1
      ORDER BY nombre, apellido`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEmpleadoPorId(id: number): Promise<Empleado | null> {
    const query = `SELECT
      e.id_empleado, e.id_tipo, e.id_cargo, e.nombre, e.apellido, e.dpi, e.nit,
      e.direccion, e.telefono,
      e.fecha_ingreso, e.salario_base,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      t.nombre AS tipo, c.nombre AS cargo
      FROM empleados e
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo
      WHERE e.id_empleado = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Empleado;
  }
  async desactivarEmpleado(id: number): Promise<void> {
    const query = 'update empleados set estado = 0 where id_empleado = ?';
    await connector.query(query, [id]);
  }
  async activarEmpleado(id: number): Promise<void> {
    const query = 'update empleados set estado = 1 where id_empleado = ?';
    await connector.query(query, [id]);
  }
  async actualizarEmpleado(id: number, empleado: Empleado): Promise<void> {
    const query = `update empleados set
      id_tipo = ?, id_cargo = ?, nombre = ?, apellido = ?, dpi = ?, nit = ?,
      direccion = ?, telefono = ?, fecha_ingreso = ?, salario_base = ?
      where id_empleado = ?`;
    const values = [
      empleado.id_tipo,
      empleado.id_cargo,
      empleado.nombre,
      empleado.apellido,
      empleado.dpi ?? null,
      empleado.nit ?? null,
      empleado.direccion,
      empleado.telefono,
      empleado.fecha_ingreso ?? null,
      empleado.salario_base,
      id,
    ];
    await connector.query(query, values);
  }
  async obtenerEmpleadosParaReporte(filtro: FiltroEmpleadosReporte): Promise<FilaEmpleadoParaReporte[]> {
    let query = `SELECT e.id_cargo, e.id_tipo, e.nombre, e.apellido, e.telefono, e.fecha_ingreso,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      t.nombre AS tipo, c.nombre AS cargo
      FROM empleados e
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo`;
    const condiciones: string[] = [];
    const params: any[] = [];
    if (filtro.idCargo) {
      condiciones.push('e.id_cargo = ?');
      params.push(filtro.idCargo);
    }
    if (filtro.idTipo) {
      condiciones.push('e.id_tipo = ?');
      params.push(filtro.idTipo);
    }
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    query += ' ORDER BY c.nombre, t.nombre, e.nombre, e.apellido';
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
