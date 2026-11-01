import { Request, Response } from 'express';
import { GET, PUT, before, route } from 'awilix-express';
import { DescuentoInscripcionServiceInterface } from '../services/interfaces/descuentoInscripcion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { responderError } from '../common/errores/responderError';

@route('/descuento-inscripcion')
export class DescuentoInscripcionController {
  constructor(private descuentoInscripcionService: DescuentoInscripcionServiceInterface) {}

  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerDescuento(req: Request, res: Response) {
    try {
      const idCiclo = parseInt(String(req.query.id_ciclo));
      const descuento = await this.descuentoInscripcionService.obtenerDescuento(idCiclo);
      res.status(200).send(descuento);
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }

  @PUT()
  @before(requierePermiso('Precios-Inscripcion', 'editar'))
  public async guardarDescuento(req: Request, res: Response) {
    try {
      const { id_ciclo, fecha_limite, monto_descuento, motivo } = req.body;
      await this.descuentoInscripcionService.guardarDescuento(
        id_ciclo,
        fecha_limite ?? null,
        monto_descuento,
        obtenerInfoAutorBitacora(req),
        motivo ?? null,
      );
      res.status(200).send({ message: 'Descuento de inscripción guardado exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }

  @route('/historial')
  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerHistorial(req: Request, res: Response) {
    try {
      const idCiclo = parseInt(String(req.query.id_ciclo));
      const historial = await this.descuentoInscripcionService.obtenerHistorial(idCiclo);
      res.status(200).send(historial);
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
}
