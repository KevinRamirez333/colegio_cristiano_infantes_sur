import { GET, PUT, before, route } from 'awilix-express';
import { DescuentoInscripcionRepository } from '../services/repositories/descuentoInscripcion.repository';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/descuento-inscripcion')
export class DescuentoInscripcionController {
  constructor(private descuentoInscripcionRepository: DescuentoInscripcionRepository) {}

  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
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
  @before(requierePermiso('Precios-Inscripcion', 'editar'))
  public async guardarDescuento(req: any, res: any) {
    try {
      const { id_ciclo, fecha_limite, monto_descuento, motivo, fecha_modificacion } = req.body;
      if (!id_ciclo) {
        res.status(400).send({ message: 'El id_ciclo es requerido' });
        return;
      }
      if (monto_descuento === undefined || monto_descuento === null || Number(monto_descuento) < 0) {
        res.status(400).send({ message: 'El monto del descuento debe ser mayor o igual a 0' });
        return;
      }
      await this.descuentoInscripcionRepository.guardar(
        id_ciclo,
        fecha_limite ?? null,
        Number(monto_descuento),
        req.usuario.id_usuario,
        motivo ?? null,
        fecha_modificacion,
      );
      res.status(200).send({ message: 'Descuento de inscripción guardado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/historial')
  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerHistorial(req: any, res: any) {
    try {
      const idCiclo = parseInt(req.query.id_ciclo);
      if (!idCiclo) {
        res.status(400).send({ message: 'El id_ciclo es requerido' });
        return;
      }
      const historial = await this.descuentoInscripcionRepository.obtenerHistorial(idCiclo);
      res.status(200).send(historial);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener el historial del descuento' });
    }
  }
}
