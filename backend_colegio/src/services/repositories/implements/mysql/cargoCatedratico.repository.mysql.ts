import { CargoCatedraticoRepository } from '../../cargoCatedratico.repository';
import { CargoCatedratico } from '../../domain/cargoCatedratico';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';

function describirCargoCatedratico(nombreCargo: string): string {
  return `Cargo ${nombreCargo} - cargo de catedrático`;
}

export class CargoCatedraticoRepositoryMySQL implements CargoCatedraticoRepository {
  async obtenerCargosCatedratico(): Promise<CargoCatedratico[]> {
    const query = `SELECT c.id_cargo, c.nombre,
      CASE WHEN cc.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM cargo_catedratico cc
      INNER JOIN cargos c ON cc.id_cargo = c.id_cargo`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  // Vincular es un INSERT la primera vez y un UPDATE (inactivo -> activo) si el vínculo ya
  // existía desactivado. Si ya estaba activo no cambia nada y no se registra.
  async vincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from cargo_catedratico where id_cargo = ? for update',
        [idCargo],
      );
      const vinculoExistente = vinculos.length > 0;
      if (vinculoExistente && vinculos[0].estado) {
        return;
      }

      await conexion.query(
        `insert into cargo_catedratico (id_cargo) values (?)
         on duplicate key update estado = 1`,
        [idCargo],
      );
      const [cargos]: any = await conexion.query('select nombre from cargos where id_cargo = ?', [idCargo]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CARGO_CATEDRATICO,
        registro_id: idCargo,
        descripcion_resumen: describirCargoCatedratico(cargos[0].nombre),
        proceso: PROCESOS_BITACORA.CARGOS,
        accion: vinculoExistente ? 'UPDATE' : 'INSERT',
        datos_anteriores: vinculoExistente ? { estado: 'inactivo' } : null,
        datos_nuevos: { estado: 'activo' },
      });
    });
  }
  async desvincularCargo(idCargo: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from cargo_catedratico where id_cargo = ? for update',
        [idCargo],
      );
      if (vinculos.length === 0 || !vinculos[0].estado) {
        return;
      }

      await conexion.query('update cargo_catedratico set estado = 0 where id_cargo = ?', [idCargo]);
      const [cargos]: any = await conexion.query('select nombre from cargos where id_cargo = ?', [idCargo]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.CARGO_CATEDRATICO,
        registro_id: idCargo,
        descripcion_resumen: describirCargoCatedratico(cargos[0].nombre),
        proceso: PROCESOS_BITACORA.CARGOS,
        accion: 'UPDATE',
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
    });
  }
  async esCargoCatedratico(idCargo: number): Promise<boolean> {
    const query = 'select 1 from cargo_catedratico where id_cargo = ? and estado = 1';
    const [rows]: any = await connector.query(query, [idCargo]);
    return rows.length > 0;
  }
}
