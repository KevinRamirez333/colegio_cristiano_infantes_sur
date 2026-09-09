import { GET, PATCH, POST, route } from 'awilix-express';
import { TipoEgresoServiceInterface } from '../services/interfaces/tipoEgreso.service.interface';
import { TipoEgreso } from '../services/repositories/domain/tipoEgreso';

@route('/tipos-egreso')
export class TipoEgresoController {
  constructor(private tipoEgresoService: TipoEgresoServiceInterface) {}
  @GET()
  public async obtenerTiposEgreso(req: any, res: any) {
    try {
      const tipos = await this.tipoEgresoService.obtenerTiposEgreso();
      res.status(200).send(tipos);
    } catch (error) {
      res.status(500).send('Error al obtener los tipos de egreso');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerTipoEgresoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const tipo = await this.tipoEgresoService.obtenerTipoEgresoPorId(id);
      if (tipo) {
        res.status(200).send(tipo);
      } else if (tipo === null) {
        res.status(404).send({ message: 'Tipo de egreso no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el tipo de egreso');
    }
  }
  @POST()
  public async crearTipoEgreso(req: any, res: any) {
    try {
      const { nombre } = req.body;
      const id = await this.tipoEgresoService.crearTipoEgreso({ nombre } as TipoEgreso);
      res.status(201).send({ id_tipo_egreso: id, message: 'Tipo de egreso creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarTipoEgreso(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre } = req.body;
      await this.tipoEgresoService.actualizarTipoEgreso(id, { nombre } as TipoEgreso);
      res.status(200).send({ message: 'Tipo de egreso actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoTipoEgreso(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.tipoEgresoService.activarTipoEgreso(id);
        res.status(200).send({ message: 'Tipo de egreso activado exitosamente' });
      } else {
        await this.tipoEgresoService.desactivarTipoEgreso(id);
        res.status(200).send({ message: 'Tipo de egreso desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del tipo de egreso');
    }
  }
}
