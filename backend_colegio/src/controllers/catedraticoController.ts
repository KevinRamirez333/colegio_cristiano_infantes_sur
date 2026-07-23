import { GET, PATCH, route } from 'awilix-express';
import { CatedraticoServiceInterface } from '../services/interfaces/catedratico.service.interface';

@route('/catedraticos')
export class CatedraticoController {
  constructor(private catedraticoService: CatedraticoServiceInterface) {}
  @GET()
  public async obtenerCatedraticos(req: any, res: any) {
    try {
      const catedraticos = await this.catedraticoService.obtenerCatedraticos();
      res.status(200).send(catedraticos);
    } catch (error) {
      res.status(500).send('Error al obtener los catedráticos');
    }
  }
  @route('/:idEmpleado')
  @GET()
  public async obtenerCatedraticoPorEmpleado(req: any, res: any) {
    try {
      const idEmpleado = parseInt(req.params.idEmpleado);
      const catedratico = await this.catedraticoService.obtenerCatedraticoPorEmpleado(idEmpleado);
      if (catedratico) {
        res.status(200).send(catedratico);
      } else if (catedratico === null) {
        res.status(404).send({ message: 'Catedrático no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el catedrático');
    }
  }
  @route('/:idEmpleado/estado')
  @PATCH()
  public async actualizarEstadoCatedratico(req: any, res: any) {
    try {
      const idEmpleado = parseInt(req.params.idEmpleado);
      const { activo } = req.body;
      if (activo) {
        await this.catedraticoService.marcarCatedratico(idEmpleado);
        res.status(200).send({ message: 'Catedrático marcado exitosamente' });
      } else {
        await this.catedraticoService.desmarcarCatedratico(idEmpleado);
        res.status(200).send({ message: 'Catedrático desmarcado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del catedrático');
    }
  }
}
