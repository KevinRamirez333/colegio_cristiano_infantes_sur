import { TipoEmpleadoRepository } from '../../tipoEmpleado.repository';
import { TipoEmpleado } from '../../domain/tipoEmpleado';
import { CargoTipoEmpleado } from '../../domain/cargoTipoEmpleado';
import connector from '../../../../common/persistence/persistence.mysql';

export class TipoEmpleadoRepositoryMySQL implements TipoEmpleadoRepository {
  async crearTipoEmpleado(tipo: TipoEmpleado): Promise<number> {
    const query = 'insert into tipos_empleado (nombre) values (?)';
    const [result]: any = await connector.query(query, [tipo.nombre]);
    return result.insertId;
  }
  async obtenerTiposEmpleado(): Promise<TipoEmpleado[]> {
    const query = `SELECT id_tipo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_empleado`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerTipoEmpleadoPorId(id: number): Promise<TipoEmpleado | null> {
    const query = `SELECT id_tipo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipos_empleado WHERE id_tipo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as TipoEmpleado;
  }
  async actualizarTipoEmpleado(id: number, tipo: TipoEmpleado): Promise<void> {
    const query = 'update tipos_empleado set nombre = ? where id_tipo = ?';
    await connector.query(query, [tipo.nombre, id]);
  }
  async activarTipoEmpleado(id: number): Promise<void> {
    const query = 'update tipos_empleado set estado = 1 where id_tipo = ?';
    await connector.query(query, [id]);
  }
  async desactivarTipoEmpleado(id: number): Promise<void> {
    const query = 'update tipos_empleado set estado = 0 where id_tipo = ?';
    await connector.query(query, [id]);
  }
  async obtenerCargosDeTipo(idTipo: number): Promise<CargoTipoEmpleado[]> {
    const query = `SELECT c.id_cargo, c.nombre,
      CASE WHEN tec.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM tipo_empleado_cargo tec
      INNER JOIN cargos c ON tec.id_cargo = c.id_cargo
      WHERE tec.id_tipo = ?`;
    const [rows]: any = await connector.query(query, [idTipo]);
    return rows;
  }
  async asignarCargoATipo(idTipo: number, idCargo: number): Promise<void> {
    const query = `insert into tipo_empleado_cargo (id_tipo, id_cargo) values (?, ?)
      on duplicate key update estado = 1`;
    await connector.query(query, [idTipo, idCargo]);
  }
  async desactivarCargoDeTipo(idTipo: number, idCargo: number): Promise<void> {
    const query = 'update tipo_empleado_cargo set estado = 0 where id_tipo = ? and id_cargo = ?';
    await connector.query(query, [idTipo, idCargo]);
  }
  async obtenerVinculoActivoDeCargo(
    idCargo: number,
  ): Promise<{ id_tipo: number; nombreTipo: string } | null> {
    const query = `SELECT tec.id_tipo, t.nombre AS nombreTipo
      FROM tipo_empleado_cargo tec
      INNER JOIN tipos_empleado t ON tec.id_tipo = t.id_tipo
      WHERE tec.id_cargo = ? AND tec.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idCargo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0];
  }
}
