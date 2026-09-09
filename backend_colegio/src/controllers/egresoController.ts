import { GET, PATCH, POST, route } from 'awilix-express';
import { EgresoServiceInterface } from '../services/interfaces/egreso.service.interface';
import { Egreso } from '../services/repositories/domain/egreso';

@route('/egresos')
export class EgresoController {
  constructor(private egresoService: EgresoServiceInterface) {}
  @GET()
  public async obtenerEgresos(req: any, res: any) {
    try {
      const egresos = await this.egresoService.obtenerEgresos();
      res.status(200).send(egresos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los egresos' });
    }
  }
  @route('/:id')
  @GET()
  public async obtenerEgresoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const egreso = await this.egresoService.obtenerEgresoPorId(id);
      if (egreso) {
        res.status(200).send(egreso);
      } else if (egreso === null) {
        res.status(404).send({ message: 'Egreso no encontrado' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @POST()
  public async crearEgreso(req: any, res: any) {
    try {
      const { id_tipo_egreso, fecha, descripcion, monto } = req.body;
      const id = await this.egresoService.crearEgreso({
        id_tipo_egreso,
        fecha,
        descripcion,
        monto,
      } as Egreso);
      res.status(201).send({ id_egreso: id, message: 'Egreso registrado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/anular')
  @PATCH()
  public async anularEgreso(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.egresoService.anularEgreso(id);
      res.status(200).send({ message: 'Egreso anulado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
