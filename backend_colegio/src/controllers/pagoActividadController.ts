import { GET, PATCH, POST, before, route } from 'awilix-express';
import { PagoActividadServiceInterface } from '../services/interfaces/pagoActividad.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/pagos-actividades')
export class PagoActividadController {
  constructor(private pagoActividadService: PagoActividadServiceInterface) {}
  @GET()
  @before(requierePermiso('Pago-Actividades', 'ver'))
  public async obtenerPagos(req: any, res: any) {
    try {
      const pagos = await this.pagoActividadService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de actividades' });
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Pago-Actividades', 'ver'))
  public async obtenerPagoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const pago = await this.pagoActividadService.obtenerPagoConDetalle(id);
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
  @before(requierePermiso('Pago-Actividades', 'crear'))
  public async crearPago(req: any, res: any) {
    try {
      const { id_encargado, fecha, detalle } = req.body;
      const id = await this.pagoActividadService.crearPago(id_encargado, fecha, detalle);
      res.status(201).send({ id_pago: id, message: 'Pago de actividades registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Pago-Actividades', 'anular'))
  public async anularPago(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.pagoActividadService.anularPago(id);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
