import { GET, PATCH, POST, route } from 'awilix-express';
import { UniformeServiceInterface } from '../services/interfaces/uniforme.service.interface';
import { Uniforme } from '../services/repositories/domain/uniforme';

@route('/uniformes')
export class UniformeController {
  constructor(private uniformeService: UniformeServiceInterface) {}
  @GET()
  public async obtenerUniformes(req: any, res: any) {
    try {
      const uniformes = await this.uniformeService.obtenerUniformes();
      res.status(200).send(uniformes);
    } catch (error) {
      res.status(500).send('Error al obtener los uniformes');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerUniformePorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const uniforme = await this.uniformeService.obtenerUniformePorId(id);
      if (uniforme) {
        res.status(200).send(uniforme);
      } else if (uniforme === null) {
        res.status(404).send({ message: 'Uniforme no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el uniforme');
    }
  }
  @POST()
  public async crearUniforme(req: any, res: any) {
    try {
      const { nombre, descripcion, monto, existencias } = req.body;
      const id = await this.uniformeService.crearUniforme({ nombre, descripcion, monto, existencias } as Uniforme);
      res.status(201).send({ id_uniforme: id, message: 'Uniforme creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarUniforme(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre, descripcion, monto, existencias } = req.body;
      await this.uniformeService.actualizarUniforme(id, { nombre, descripcion, monto, existencias } as Uniforme);
      res.status(200).send({ message: 'Uniforme actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoUniforme(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.uniformeService.activarUniforme(id);
        res.status(200).send({ message: 'Uniforme activado exitosamente' });
      } else {
        await this.uniformeService.desactivarUniforme(id);
        res.status(200).send({ message: 'Uniforme desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del uniforme');
    }
  }
}
