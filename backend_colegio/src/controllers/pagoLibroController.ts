import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoLibroServiceInterface } from '../services/interfaces/pagoLibro.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/pagos-libros')
export class PagoLibroController {
  constructor(private pagoLibroService: PagoLibroServiceInterface) {}
  @GET()
  @before(requierePermiso('Pago-Libros', 'ver'))
  public async obtenerPagos(req: any, res: any) {
    try {
      const pagos = await this.pagoLibroService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de libros' });
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Pago-Libros', 'ver'))
  public async obtenerPagoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const pago = await this.pagoLibroService.obtenerPagoConDetalle(id);
      if (pago) {
        res.status(200).send(pago);
      } else if (pago === null) {
        res.status(404).send({ message: 'Pago no encontrado' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @POST()
  @before(requierePermiso('Pago-Libros', 'crear'))
  public async crearPago(req: any, res: any) {
    try {
      const { id_encargado, id_ciclo, fecha, detalle } = req.body;
      const id = await this.pagoLibroService.crearPago(id_encargado, id_ciclo, fecha, detalle);
      res.status(201).send({ id_pago_libro: id, message: 'Pago de libros registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Libros', 'anular'))
  public async anularPago(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.pagoLibroService.anularPago(id);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
