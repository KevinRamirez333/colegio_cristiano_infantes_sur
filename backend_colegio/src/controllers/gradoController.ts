import { GET, PATCH, POST, route } from 'awilix-express';
import { GradoServiceInterface } from '../services/interfaces/grado.service.interface';
import { Grado } from '../services/repositories/domain/grado';

@route('/grados')
export class GradoController {
  constructor(private gradoService: GradoServiceInterface) {}
  @GET()
  public async obtenerGrados(req: any, res: any) {
    try {
      const grados = await this.gradoService.obtenerGrados();
      res.status(200).send(grados);
    } catch (error) {
      res.status(500).send('Error al obtener los grados');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerGradoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const grado = await this.gradoService.obtenerGradoPorId(id);
      if (grado) {
        res.status(200).send(grado);
      } else if (grado === null) {
        res.status(404).send({ message: 'Grado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el grado');
    }
  }
  @POST()
  public async crearGrado(req: any, res: any) {
    try {
      const { id_nivel, nombre } = req.body;
      const id = await this.gradoService.crearGrado({ id_nivel, nombre } as Grado);
      res.status(201).send({ id_grado: id, message: 'Grado creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarGrado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { id_nivel, nombre } = req.body;
      await this.gradoService.actualizarGrado(id, { id_nivel, nombre } as Grado);
      res.status(200).send({ message: 'Grado actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoGrado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.gradoService.activarGrado(id);
        res.status(200).send({ message: 'Grado activado exitosamente' });
      } else {
        await this.gradoService.desactivarGrado(id);
        res.status(200).send({ message: 'Grado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del grado');
    }
  }
  @route('/:id/libros')
  @GET()
  public async obtenerLibrosDeGrado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const libros = await this.gradoService.obtenerLibrosDeGrado(id);
      res.status(200).send(libros);
    } catch (error) {
      res.status(500).send('Error al obtener los libros del grado');
    }
  }
}
