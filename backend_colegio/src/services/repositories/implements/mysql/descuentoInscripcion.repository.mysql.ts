import { DescuentoInscripcionRepository } from '../../descuentoInscripcion.repository';
import { DescuentoInscripcion } from '../../domain/descuentoInscripcion';
import connector from '../../../../common/persistence/persistence.mysql';

export class DescuentoInscripcionRepositoryMySQL implements DescuentoInscripcionRepository {
  async obtenerPorCiclo(idCiclo: number): Promise<DescuentoInscripcion> {
    const query = 'select id_ciclo, fecha_limite, monto_descuento from descuento_inscripcion where id_ciclo = ?';
    const [rows]: any = await connector.query(query, [idCiclo]);
    if (rows.length === 0) {
      return { id_ciclo: idCiclo, fecha_limite: null, monto_descuento: 0 };
    }
    return rows[0] as DescuentoInscripcion;
  }

  async guardar(idCiclo: number, fechaLimite: string | null, montoDescuento: number): Promise<void> {
    const query = `insert into descuento_inscripcion (id_ciclo, fecha_limite, monto_descuento) values (?, ?, ?)
      on duplicate key update fecha_limite = values(fecha_limite), monto_descuento = values(monto_descuento)`;
    await connector.query(query, [idCiclo, fechaLimite, montoDescuento]);
  }
}
