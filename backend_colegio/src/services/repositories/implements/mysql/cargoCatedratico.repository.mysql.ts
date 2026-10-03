import { CargoCatedraticoRepository } from '../../cargoCatedratico.repository';
import { CargoCatedratico } from '../../domain/cargoCatedratico';
import connector from '../../../../common/persistence/persistence.mysql';

export class CargoCatedraticoRepositoryMySQL implements CargoCatedraticoRepository {
  async obtenerCargosCatedratico(): Promise<CargoCatedratico[]> {
    const query = `SELECT c.id_cargo, c.nombre,
      CASE WHEN cc.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM cargo_catedratico cc
      INNER JOIN cargos c ON cc.id_cargo = c.id_cargo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async vincularCargo(idCargo: number): Promise<void> {
    const query = `insert into cargo_catedratico (id_cargo) values (?)
      on duplicate key update estado = 1`;
    await connector.query(query, [idCargo]);
  }
  async desvincularCargo(idCargo: number): Promise<void> {
    const query = 'update cargo_catedratico set estado = 0 where id_cargo = ?';
    await connector.query(query, [idCargo]);
  }
  async esCargoCatedratico(idCargo: number): Promise<boolean> {
    const query = 'select 1 from cargo_catedratico where id_cargo = ? and estado = 1';
    const [rows]: any = await connector.query(query, [idCargo]);
    return rows.length > 0;
  }
}
