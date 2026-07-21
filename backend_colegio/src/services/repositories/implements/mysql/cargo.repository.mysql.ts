import { CargoRepository } from '../../cargo.repository';
import { Cargo } from '../../domain/cargo';
import connector from '../../../../common/persistence/persistence.mysql';

export class CargoRepositoryMySQL implements CargoRepository {
  async crearCargo(cargo: Cargo): Promise<number> {
    const query = 'insert into cargos (nombre) values (?)';
    const [result]: any = await connector.query(query, [cargo.nombre]);
    return result.insertId;
  }
  async obtenerCargos(): Promise<Cargo[]> {
    const query = `SELECT id_cargo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM cargos`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCargoPorId(id: number): Promise<Cargo | null> {
    const query = `SELECT id_cargo, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM cargos WHERE id_cargo = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Cargo;
  }
  async actualizarCargo(id: number, cargo: Cargo): Promise<void> {
    const query = 'update cargos set nombre = ? where id_cargo = ?';
    await connector.query(query, [cargo.nombre, id]);
  }
  async activarCargo(id: number): Promise<void> {
    const query = 'update cargos set estado = 1 where id_cargo = ?';
    await connector.query(query, [id]);
  }
  async desactivarCargo(id: number): Promise<void> {
    const query = 'update cargos set estado = 0 where id_cargo = ?';
    await connector.query(query, [id]);
  }
}
