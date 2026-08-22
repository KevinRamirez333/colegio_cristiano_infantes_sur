import { GET, PATCH, POST, route } from 'awilix-express';
import { PagoInscripcionServiceInterface } from '../services/interfaces/pagoInscripcion.service.interface';

@route('/pagos-inscripciones')
export class PagoInscripcionController {
  constructor(private pagoInscripcionService: PagoInscripcionServiceInterface) {}
  @GET()
  public async obtenerPagos(req: any, res: any) {
    try {
      const pagos = await this.pagoInscripcionService.obtenerPagos();
      res.status(200).send(pagos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los pagos de inscripción' });
    }
  }
  @route('/:id')
  @GET()
  public async obtenerPagoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const pago = await this.pagoInscripcionService.obtenerPagoConDetalle(id);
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
  public async crearPago(req: any, res: any) {
    try {
      const { id_encargado, id_ciclo, fecha, detalle } = req.body;
      const id = await this.pagoInscripcionService.crearPago(id_encargado, id_ciclo, fecha, detalle);
      res.status(201).send({ id_pago: id, message: 'Pago de inscripción registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/anular')
  @PATCH()
  public async anularPago(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.pagoInscripcionService.anularPago(id);
      res.status(200).send({ message: 'Pago anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
