import { GET, PUT, route } from 'awilix-express';
import { DescuentoInscripcionRepository } from '../services/repositories/descuentoInscripcion.repository';

@route('/descuento-inscripcion')
export class DescuentoInscripcionController {
  constructor(private descuentoInscripcionRepository: DescuentoInscripcionRepository) {}

  @GET()
  public async obtenerDescuento(req: any, res: any) {
    try {
      const idCiclo = parseInt(req.query.id_ciclo);
      if (!idCiclo) {
        res.status(400).send({ message: 'El id_ciclo es requerido' });
        return;
      }
      const descuento = await this.descuentoInscripcionRepository.obtenerPorCiclo(idCiclo);
      res.status(200).send(descuento);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener el descuento de inscripción' });
    }
  }

  @PUT()
  public async guardarDescuento(req: any, res: any) {
    try {
      const { id_ciclo, fecha_limite, monto_descuento } = req.body;
      if (!id_ciclo) {
        res.status(400).send({ message: 'El id_ciclo es requerido' });
        return;
      }
      if (monto_descuento === undefined || monto_descuento === null || Number(monto_descuento) < 0) {
        res.status(400).send({ message: 'El monto del descuento debe ser mayor o igual a 0' });
        return;
      }
      await this.descuentoInscripcionRepository.guardar(id_ciclo, fecha_limite ?? null, Number(monto_descuento));
      res.status(200).send({ message: 'Descuento de inscripción guardado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
