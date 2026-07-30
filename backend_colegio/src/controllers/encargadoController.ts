import { GET, PATCH, POST, route } from 'awilix-express';
import { EncargadoServiceInterface } from '../services/interfaces/encargado.service.interface';
import { Encargado } from '../services/repositories/domain/encargado';

@route('/encargados')
export class EncargadoController {
  constructor(private encargadoService: EncargadoServiceInterface) {}
  @GET()
  public async obtenerEncargados(req: any, res: any) {
    try {
      const encargados = await this.encargadoService.obtenerEncargados();
      res.status(200).send(encargados);
    } catch (error) {
      res.status(500).send('Error al obtener los encargados');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerEncargadoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const encargado = await this.encargadoService.obtenerEncargadoPorId(id);
      if (encargado) {
        res.status(200).send(encargado);
      } else if (encargado === null) {
        res.status(404).send({ message: 'Encargado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el encargado');
    }
  }
  @POST()
  public async crearEncargado(req: any, res: any) {
    try {
      const { nombre, apellido, telefono, direccion } = req.body;
      const id = await this.encargadoService.crearEncargado({
        nombre,
        apellido,
        telefono,
        direccion,
      } as Encargado);
      res.status(201).send({ id_encargado: id, message: 'Encargado creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarEncargado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre, apellido, telefono, direccion } = req.body;
      await this.encargadoService.actualizarEncargado(id, {
        nombre,
        apellido,
        telefono,
        direccion,
      } as Encargado);
      res.status(200).send({ message: 'Encargado actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoEncargado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.encargadoService.activarEncargado(id);
        res.status(200).send({ message: 'Encargado activado exitosamente' });
      } else {
        await this.encargadoService.desactivarEncargado(id);
        res.status(200).send({ message: 'Encargado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del encargado');
    }
  }
  @route('/:id/alumnos')
  @GET()
  public async obtenerAlumnosDeEncargado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const alumnos = await this.encargadoService.obtenerAlumnosDeEncargado(id);
      res.status(200).send(alumnos);
    } catch (error) {
      res.status(500).send('Error al obtener los alumnos del encargado');
    }
  }
}
