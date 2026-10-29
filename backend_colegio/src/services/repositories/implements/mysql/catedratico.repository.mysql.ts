import { CatedraticoRepository, CatedraticoSelector } from '../../catedratico.repository';
import { Catedratico } from '../../domain/catedratico';
import { InfoAutorBitacora } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import {
  desmarcarCatedraticoEnTransaccion,
  marcarCatedraticoEnTransaccion,
} from '../../../../common/persistence/catedratico/cambiarCatedraticoEnTransaccion.mysql';

export class CatedraticoRepositoryMySQL implements CatedraticoRepository {
  async obtenerCatedraticos(): Promise<Catedratico[]> {
    // Ya no se descubre "quién podría ser catedrático" buscando el cargo por texto:
    // la tabla catedraticos se llena sola (ver EmpleadoService.sincronizarCatedraticoPorCambioDeCargo
    // y cargo_catedratico), así que esta tabla solo lista a quien ya tiene registro ahí.
    const query = `SELECT
      e.id_empleado, e.nombre, e.apellido, e.dpi,
      t.nombre AS tipo, c.nombre AS cargo,
      CASE WHEN cat.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM catedraticos cat
      INNER JOIN empleados e ON cat.id_empleado = e.id_empleado
      INNER JOIN cargos c ON e.id_cargo = c.id_cargo
      INNER JOIN tipos_empleado t ON e.id_tipo = t.id_tipo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerCatedraticosSelector(): Promise<CatedraticoSelector[]> {
    const query = `SELECT e.id_empleado, e.nombre, e.apellido
      FROM catedraticos cat
      INNER JOIN empleados e ON cat.id_empleado = e.id_empleado
      WHERE cat.estado = 1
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
  // Marcar y desmarcar a mano (pantalla de Catedráticos) no piden motivo: es una pausa reversible.
  // Los cambios automáticos por cargo o por desactivar al empleado los hace el repositorio de
  // empleados con estas mismas funciones.
  async marcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      await marcarCatedraticoEnTransaccion(conexion, idEmpleado, infoAutor);
    });
  }
  async desmarcarCatedratico(idEmpleado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      await desmarcarCatedraticoEnTransaccion(conexion, idEmpleado, infoAutor, null);
    });
  }
}
